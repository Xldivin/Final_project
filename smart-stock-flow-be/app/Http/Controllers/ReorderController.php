<?php

namespace App\Http\Controllers;

use App\Models\Reorder;
use App\Models\Inventory;
use App\Models\Alert;
use App\Models\Supplier;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Validator;

class ReorderController extends Controller
{
    public function index(Request $request)
    {
        $query = Reorder::with(['inventory', 'supplier'])->latest();

        if ($this->isSupplierUser()) {
            $supplierId = $this->currentSupplierId();

            if (!$supplierId) {
                return response()->json(['data' => [], 'total' => 0]);
            }

            $query->where('supplier_id', $supplierId);
        }

        if ($request->has('status') && $request->status !== 'all') {
            $query->where('status', $request->status);
        }

        if (!$this->isSupplierUser() && $request->has('supplier_id')) {
            $query->where('supplier_id', $request->supplier_id);
        }

        return response()->json($query->paginate($request->get('per_page', 15)));
    }

    public function lowStock()
    {
        $defaultSupplier = \App\Models\Supplier::orderByDesc('rating')->first();

        $lowStockItems = Inventory::whereRaw('stock <= threshold')
            ->get()
            ->map(function ($item) use ($defaultSupplier) {
                return [
                    'id' => $item->id,
                    'inventory_id' => $item->id,
                    'sku' => $item->sku,
                    'name' => $item->name,
                    'current_stock' => $item->stock,
                    'reorder_point' => $item->threshold,
                    'supplier_id' => $defaultSupplier?->id,
                    'supplier' => $defaultSupplier?->name ?? 'No supplier',
                    'urgency' => $this->calculateUrgency($item->stock, $item->threshold),
                    'suggested_qty' => $this->calculateSuggestedQty($item->threshold),
                    'unit_price' => $item->price,
                ];
            });

        return response()->json($lowStockItems);
    }

    public function lowStockAlerts()
    {
        return $this->lowStock();
    }

    public function pending()
    {
        $query = Reorder::whereIn('status', ['pending_approval', 'approved', 'accepted', 'shipped', 'in_transit'])
            ->with(['inventory', 'supplier'])
            ->orderBy('created_at', 'desc');

        if ($this->isSupplierUser()) {
            $query->where('supplier_id', $this->currentSupplierId());
        }

        $pending = $query->get();

        return response()->json($pending);
    }

    public function create(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'inventory_id' => 'required|exists:inventories,id',
            'supplier_id' => 'required|exists:suppliers,id',
            'quantity' => 'required|integer|min:1',
            'unit_price' => 'required|numeric|min:0',
            'notes' => 'nullable|string',
            'expected_delivery' => 'nullable|date'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $data = $request->all();
        $data['order_number'] = 'PO-' . date('Y') . '-' . str_pad(Reorder::count() + 1, 4, '0', STR_PAD_LEFT);
        $data['total_amount'] = $data['quantity'] * $data['unit_price'];

        $reorder = Reorder::create($data);
        $this->logActivity('reorder_created', $reorder, "Created reorder {$reorder->order_number}.");

        return response()->json([
            'message' => 'Reorder created successfully',
            'reorder' => $reorder->load(['inventory', 'supplier'])
        ], 201);
    }

    public function store(Request $request)
    {
        return $this->create($request);
    }

    public function show($id)
    {
        $reorder = Reorder::with(['inventory', 'supplier'])->findOrFail($id);
        $this->authorizeSupplierOrder($reorder);

        return response()->json($reorder);
    }

    public function update(Request $request, $id)
    {
        $reorder = Reorder::findOrFail($id);

        $validator = Validator::make($request->all(), [
            'quantity' => 'sometimes|integer|min:1',
            'unit_price' => 'sometimes|numeric|min:0',
            'status' => 'sometimes|in:pending_approval,approved,accepted,rejected,shipped,in_transit,delivered,cancelled',
            'notes' => 'nullable|string',
            'expected_delivery' => 'nullable|date',
            'shipping_date' => 'nullable|date',
            'tracking_number' => 'nullable|string|max:255',
            'courier_name' => 'nullable|string|max:255',
            'actual_delivery' => 'nullable|date'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $data = $request->all();
        if (isset($data['quantity']) || isset($data['unit_price'])) {
            $quantity = $data['quantity'] ?? $reorder->quantity;
            $unitPrice = $data['unit_price'] ?? $reorder->unit_price;
            $data['total_amount'] = $quantity * $unitPrice;
        }

        $reorder->update($data);

        return response()->json([
            'message' => 'Reorder updated successfully',
            'reorder' => $reorder->load(['inventory', 'supplier'])
        ]);
    }

    public function approve($id)
    {
        $reorder = Reorder::findOrFail($id);
        $reorder->update(['status' => 'approved']);
        $this->notifyManagers('Purchase order approved', "{$reorder->order_number} was approved and sent to {$reorder->supplier?->name}.");
        $this->logActivity('reorder_approved', $reorder, "Approved reorder {$reorder->order_number}.");

        return response()->json([
            'message' => 'Reorder approved successfully',
            'reorder' => $reorder->load(['inventory', 'supplier'])
        ]);
    }

    public function accept($id)
    {
        $reorder = Reorder::with(['inventory', 'supplier'])->findOrFail($id);
        $this->authorizeSupplierOrder($reorder);

        if (!in_array($reorder->status, ['approved', 'accepted'])) {
            return response()->json(['message' => 'Only approved orders can be accepted.'], 422);
        }

        $reorder->update(['status' => 'accepted']);
        $this->notifyManagers('Supplier accepted order', "{$reorder->supplier?->name} accepted {$reorder->order_number}.");
        $this->logActivity('reorder_accepted', $reorder, "Supplier accepted reorder {$reorder->order_number}.");

        return response()->json([
            'message' => 'Order accepted successfully',
            'reorder' => $reorder->fresh()->load(['inventory', 'supplier'])
        ]);
    }

    public function reject(Request $request, $id)
    {
        $reorder = Reorder::with(['inventory', 'supplier'])->findOrFail($id);
        $isSupplier = $this->isSupplierUser();

        if ($isSupplier) {
            $this->authorizeSupplierOrder($reorder);
        }

        $validator = Validator::make($request->all(), [
            'rejection_reason' => $isSupplier ? 'required|string|max:1000' : 'nullable|string|max:1000',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $status = $isSupplier ? 'rejected' : 'cancelled';
        $reason = $request->input('rejection_reason', $reorder->notes);

        $reorder->update([
            'status' => $status,
            'notes' => $reason,
        ]);

        if ($isSupplier) {
            $this->notifyManagers('Supplier rejected order', "{$reorder->supplier?->name} rejected {$reorder->order_number}. Reason: {$reason}");
        }
        $this->logActivity($isSupplier ? 'reorder_rejected' : 'reorder_cancelled', $reorder, "{$reorder->order_number} status changed to {$status}.");

        return response()->json([
            'message' => 'Reorder rejected successfully',
            'reorder' => $reorder->load(['inventory', 'supplier'])
        ]);
    }

    public function ship(Request $request, $id)
    {
        $reorder = Reorder::with(['inventory', 'supplier'])->findOrFail($id);
        $this->authorizeSupplierOrder($reorder);

        if (!in_array($reorder->status, ['accepted', 'shipped'])) {
            return response()->json(['message' => 'Only accepted orders can be marked as shipped.'], 422);
        }

        $validator = Validator::make($request->all(), [
            'shipping_date' => 'required|date',
            'tracking_number' => 'nullable|string|max:255',
            'courier_name' => 'nullable|string|max:255',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $wasAlreadyShipped = $reorder->status === 'shipped';

        $reorder->update([
            ...$validator->validated(),
            'status' => 'shipped',
        ]);

        if (!$wasAlreadyShipped && $reorder->inventory) {
            $reorder->inventory->increment('stock', $reorder->quantity);
            $this->updateSupplierDeliveryPerformance($reorder->fresh());
        }

        $this->notifyManagers('Supplier shipped order', "{$reorder->supplier?->name} shipped {$reorder->order_number}.");
        $this->logActivity('reorder_shipped', $reorder, "Supplier shipped reorder {$reorder->order_number}.");

        return response()->json([
            'message' => 'Order marked as shipped successfully',
            'reorder' => $reorder->fresh()->load(['inventory', 'supplier'])
        ]);
    }

    public function destroy($id)
    {
        Reorder::findOrFail($id)->delete();

        return response()->json([
            'message' => 'Reorder deleted successfully'
        ]);
    }

    public function history()
    {
        $query = Reorder::whereIn('status', ['delivered', 'cancelled', 'rejected'])
            ->with(['inventory', 'supplier'])
            ->orderBy('updated_at', 'desc');

        if ($this->isSupplierUser()) {
            $query->where('supplier_id', $this->currentSupplierId());
        }

        $history = $query->get();

        return response()->json($history);
    }

    public function thresholds()
    {
        // In a real app, this might be stored in a separate table
        $thresholds = [
            'default_reorder_point' => 50,
            'critical_threshold' => 25,
            'auto_reorder_enabled' => true,
            'lead_time_days' => 7
        ];

        return response()->json($thresholds);
    }

    public function updateThresholds(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'default_reorder_point' => 'sometimes|integer|min:0',
            'critical_threshold' => 'sometimes|integer|min:0',
            'auto_reorder_enabled' => 'sometimes|boolean',
            'lead_time_days' => 'sometimes|integer|min:0'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        // In a real app, save to database
        // For now, just return success
        return response()->json([
            'message' => 'Thresholds updated successfully',
            'thresholds' => $request->all()
        ]);
    }

    public function autoSuggestions()
    {
        return $this->lowStock();
    }

    private function calculateUrgency($currentStock, $threshold)
    {
        $ratio = $currentStock / $threshold;
        if ($ratio <= 0.3) return 'critical';
        if ($ratio <= 0.7) return 'high';
        if ($ratio <= 1) return 'medium';
        return 'low';
    }

    private function calculateSuggestedQty($threshold)
    {
        return $threshold * 2; // Double the threshold as suggested quantity
    }

    private function isSupplierUser(): bool
    {
        return strtolower(Auth::user()?->role?->name ?? '') === 'supplier';
    }

    private function currentSupplierId(): ?int
    {
        $user = Auth::user();

        if (!$user) {
            return null;
        }

        return $user->supplier_id
            ?? Supplier::where('email', $user->email)->value('id');
    }

    private function authorizeSupplierOrder(Reorder $reorder): void
    {
        if ($this->isSupplierUser() && $reorder->supplier_id !== $this->currentSupplierId()) {
            abort(403, 'You can only access orders assigned to your supplier account.');
        }
    }

    private function notifyManagers(string $title, string $message): void
    {
        Alert::create([
            'title' => $title,
            'message' => $message,
            'type' => 'info',
            'category' => 'orders',
            'read' => false,
            'data' => [],
        ]);
    }

    private function updateSupplierDeliveryPerformance(Reorder $reorder): void
    {
        if (!$reorder->supplier_id) {
            return;
        }

        $completedOrders = Reorder::where('supplier_id', $reorder->supplier_id)
            ->whereIn('status', ['shipped', 'in_transit', 'delivered'])
            ->whereNotNull('shipping_date')
            ->whereNotNull('expected_delivery')
            ->get();

        if ($completedOrders->isEmpty()) {
            return;
        }

        $onTimeOrders = $completedOrders->filter(
            fn(Reorder $order) => $order->shipping_date <= $order->expected_delivery
        )->count();

        $onTimeDelivery = round(($onTimeOrders / $completedOrders->count()) * 100, 2);

        $supplier = Supplier::find($reorder->supplier_id);

        if (!$supplier) {
            return;
        }

        $supplier->update([
            'on_time_delivery' => $onTimeDelivery,
            'performance_metrics' => [
                'measured_orders' => $completedOrders->count(),
                'on_time_orders' => $onTimeOrders,
                'late_orders' => $completedOrders->count() - $onTimeOrders,
                'last_supplied_order' => $reorder->order_number,
                'last_supply_date' => $reorder->shipping_date,
            ],
        ]);
    }

    private function logActivity(string $action, Reorder $reorder, string $description): void
    {
        if (!Auth::id()) {
            return;
        }

        ActivityLog::create([
            'user_id' => Auth::id(),
            'action' => $action,
            'model_type' => Reorder::class,
            'model_id' => $reorder->id,
            'description' => $description,
            'new_values' => $reorder->fresh()?->toArray(),
            'ip_address' => request()->ip(),
            'user_agent' => request()->userAgent(),
        ]);
    }
}
