<?php

namespace App\Http\Controllers;

use App\Models\Inventory;
use App\Models\PosTransaction;
use App\Models\Alert;
use App\Models\ActivityLog;
use App\Models\NotificationRule;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;

class PosController extends Controller
{
    public function index(Request $request)
    {
        return response()->json(
            PosTransaction::with(['items', 'user:id,name,email'])
                ->latest()
                ->paginate($request->get('per_page', 15))
        );
    }

    public function checkout(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'items' => 'required|array|min:1',
            'items.*.inventory_id' => 'required|integer|exists:inventories,id',
            'items.*.quantity' => 'required|integer|min:1',
            'paid_amount' => 'nullable|numeric|min:0',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $payload = $validator->validated();

        $transaction = DB::transaction(function () use ($payload, $request) {
            $cart = collect($payload['items']);
            $inventoryIds = $cart->pluck('inventory_id')->unique()->values();
            $inventoryItems = Inventory::whereIn('id', $inventoryIds)->lockForUpdate()->get()->keyBy('id');

            $lineItems = [];
            $subtotal = 0;

            foreach ($cart as $cartItem) {
                $inventory = $inventoryItems->get($cartItem['inventory_id']);
                $quantity = (int) $cartItem['quantity'];

                if (!$inventory || $inventory->stock < $quantity) {
                    $productName = $inventory?->name ?? 'Selected product';

                    throw ValidationException::withMessages([
                        'items' => ["{$productName} does not have enough stock."],
                    ]);
                }

                $unitPrice = (float) $inventory->price;
                $lineTotal = round($unitPrice * $quantity, 2);
                $subtotal += $lineTotal;

                $lineItems[] = [
                    'inventory' => $inventory,
                    'quantity' => $quantity,
                    'unit_price' => $unitPrice,
                    'line_total' => $lineTotal,
                ];
            }

            $total = round($subtotal, 2);
            $paidAmount = isset($payload['paid_amount']) ? (float) $payload['paid_amount'] : null;

            $transaction = PosTransaction::create([
                'transaction_number' => $this->generateTransactionNumber(),
                'user_id' => $request->user()?->id,
                'subtotal' => $subtotal,
                'total' => $total,
                'paid_amount' => $paidAmount,
                'change_amount' => $paidAmount !== null ? max(round($paidAmount - $total, 2), 0) : null,
                'status' => 'completed',
            ]);

            foreach ($lineItems as $lineItem) {
                $inventory = $lineItem['inventory'];

                $transaction->items()->create([
                    'inventory_id' => $inventory->id,
                    'sku' => $inventory->sku,
                    'product_name' => $inventory->name,
                    'quantity' => $lineItem['quantity'],
                    'unit_price' => $lineItem['unit_price'],
                    'line_total' => $lineItem['line_total'],
                ]);

                $metadata = $inventory->metadata ?? [];
                $metadata['sold_30_days'] = (int) ($metadata['sold_30_days'] ?? 0) + $lineItem['quantity'];

                $inventory->update([
                    'stock' => $inventory->stock - $lineItem['quantity'],
                    'metadata' => $metadata,
                ]);

                $inventory->refresh();
                $this->createLowStockAlertIfNeeded($inventory);
            }

            ActivityLog::create([
                'user_id' => $request->user()?->id,
                'action' => 'pos_sale_completed',
                'model_type' => PosTransaction::class,
                'model_id' => $transaction->id,
                'description' => $request->user()?->name . " completed sale {$transaction->transaction_number}.",
                'new_values' => [
                    'transaction_number' => $transaction->transaction_number,
                    'total' => $transaction->total,
                    'items' => $transaction->items()->get(['product_name', 'quantity', 'line_total'])->toArray(),
                ],
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
            ]);

            return $transaction->load(['items', 'user:id,name,email']);
        });

        return response()->json([
            'message' => 'Sale completed successfully',
            'transaction' => $transaction,
        ], 201);
    }

    private function generateTransactionNumber(): string
    {
        do {
            $number = 'POS-' . now()->format('Ymd') . '-' . str_pad((string) random_int(1, 99999), 5, '0', STR_PAD_LEFT);
        } while (PosTransaction::where('transaction_number', $number)->exists());

        return $number;
    }

    private function createLowStockAlertIfNeeded(Inventory $inventory): void
    {
        if ($inventory->stock > $inventory->threshold || !$this->lowStockRuleEnabled()) {
            return;
        }

        $type = $inventory->stock <= ($inventory->threshold * 0.5) ? 'critical' : 'warning';

        Alert::updateOrCreate(
            [
                'category' => 'inventory',
                'title' => "Low Stock Alert: {$inventory->name}",
                'resolved_at' => null,
            ],
            [
                'message' => "{$inventory->name} stock is {$inventory->stock}, below reorder threshold {$inventory->threshold}.",
                'type' => $type,
                'read' => false,
                'data' => [
                    'inventory_id' => $inventory->id,
                    'sku' => $inventory->sku,
                    'stock' => $inventory->stock,
                    'threshold' => $inventory->threshold,
                ],
            ]
        );
    }

    private function lowStockRuleEnabled(): bool
    {
        $rule = NotificationRule::where('trigger_type', 'low_stock')
            ->orWhere('name', 'like', '%Low Stock%')
            ->first();

        return $rule?->enabled ?? true;
    }
}
