<?php

namespace App\Services;

use App\Models\Inventory;
use App\Models\Reorder;
use Carbon\Carbon;
use Illuminate\Support\Facades\Http;

class AiForecastingService
{
    public function baseUrl(): string
    {
        return rtrim(env('AI_SERVICE_URL', 'http://127.0.0.1:8100'), '/');
    }

    public function metrics(): array
    {
        return $this->get('/metrics');
    }

    public function train(bool $includeLstm = false): array
    {
        return $this->post('/train', [
            'include_lstm' => $includeLstm,
            'business_data' => $this->businessData(),
        ]);
    }

    public function forecast(int $productId, int $horizonDays = 30, ?string $modelName = null): array
    {
        return $this->post('/forecast', [
            'product_id' => $productId,
            'horizon_days' => $horizonDays,
            'model_name' => $this->normalizeModelName($modelName),
            'business_data' => $this->businessData(),
        ]);
    }

    public function smartReorder(int $productId, int $currentStock, ?int $supplierId = null, int $horizonDays = 30, ?string $modelName = null): array
    {
        return $this->post('/smart-reorder', [
            'product_id' => $productId,
            'current_stock' => $currentStock,
            'supplier_id' => $supplierId,
            'horizon_days' => $horizonDays,
            'model_name' => $this->normalizeModelName($modelName),
            'business_data' => $this->businessData(),
        ]);
    }

    public function businessData(): array
    {
        return [
            'demand_history' => $this->demandHistory(),
            'stock_movement' => $this->stockMovement(),
            'supplier_lead_time' => $this->supplierLeadTime(),
            'reorder_outcomes' => $this->reorderOutcomes(),
        ];
    }

    private function demandHistory(): array
    {
        return Inventory::query()
            ->get()
            ->flatMap(function (Inventory $item) {
                $sold30Days = (int) data_get($item->metadata, 'sold_30_days', max($item->threshold, 1));
                $dailyAverage = max(1, (int) round($sold30Days / 30));

                return collect(range(59, 0))->map(function (int $daysAgo) use ($item, $dailyAverage) {
                    $date = now()->subDays($daysAgo);
                    $seasonalBoost = in_array((int) $date->format('N'), [5, 6], true) ? 1.15 : 1.0;
                    $quantitySold = max(0, (int) round($dailyAverage * $seasonalBoost));

                    return [
                        'date' => $date->toDateString(),
                        'product_id' => $item->id,
                        'sku' => $item->sku,
                        'quantity_sold' => $quantitySold,
                        'unit_price' => (float) $item->price,
                        'promotion_flag' => 0,
                        'holiday_flag' => 0,
                    ];
                });
            })
            ->values()
            ->all();
    }

    private function stockMovement(): array
    {
        return Inventory::query()
            ->get()
            ->flatMap(function (Inventory $item) {
                $sold30Days = (int) data_get($item->metadata, 'sold_30_days', max($item->threshold, 1));
                $dailyAverage = max(1, (int) round($sold30Days / 30));

                return collect(range(59, 0))->map(function (int $daysAgo) use ($item, $dailyAverage) {
                    $date = now()->subDays($daysAgo);
                    $stockIn = Reorder::where('inventory_id', $item->id)
                        ->whereIn('status', ['shipped', 'in_transit', 'delivered'])
                        ->whereDate('shipping_date', $date->toDateString())
                        ->sum('quantity');
                    $closingStock = max(0, $item->stock - ($dailyAverage * $daysAgo));
                    $openingStock = $closingStock + $dailyAverage - $stockIn;

                    return [
                        'date' => $date->toDateString(),
                        'product_id' => $item->id,
                        'opening_stock' => max(0, (int) $openingStock),
                        'stock_in' => (int) $stockIn,
                        'stock_out' => $dailyAverage,
                        'closing_stock' => (int) $closingStock,
                        'damaged_stock' => 0,
                    ];
                });
            })
            ->values()
            ->all();
    }

    private function supplierLeadTime(): array
    {
        $rows = Reorder::with('supplier')
            ->whereNotNull('expected_delivery')
            ->whereNotNull('shipping_date')
            ->get()
            ->map(function (Reorder $order) {
                $orderDate = Carbon::parse($order->created_at);
                $expected = Carbon::parse($order->expected_delivery);
                $actual = Carbon::parse($order->shipping_date);

                return [
                    'supplier_id' => $order->supplier_id,
                    'product_id' => $order->inventory_id,
                    'order_date' => $orderDate->toDateString(),
                    'expected_delivery_date' => $expected->toDateString(),
                    'actual_delivery_date' => $actual->toDateString(),
                    'lead_time_days' => max(1, $orderDate->diffInDays($actual)),
                    'on_time' => $actual->lessThanOrEqualTo($expected) ? 1 : 0,
                ];
            });

        if ($rows->isNotEmpty()) {
            return $rows->values()->all();
        }

        return Inventory::query()->get()->map(fn(Inventory $item) => [
            'supplier_id' => Reorder::where('inventory_id', $item->id)->value('supplier_id') ?? 1,
            'product_id' => $item->id,
            'order_date' => now()->subDays(7)->toDateString(),
            'expected_delivery_date' => now()->subDays(2)->toDateString(),
            'actual_delivery_date' => now()->subDays(2)->toDateString(),
            'lead_time_days' => 5,
            'on_time' => 1,
        ])->values()->all();
    }

    private function reorderOutcomes(): array
    {
        $rows = Reorder::query()
            ->get()
            ->map(fn(Reorder $order) => [
                'order_id' => $order->id,
                'product_id' => $order->inventory_id,
                'supplier_id' => $order->supplier_id,
                'order_date' => Carbon::parse($order->created_at)->toDateString(),
                'quantity_ordered' => $order->quantity,
                'quantity_received' => in_array($order->status, ['shipped', 'in_transit', 'delivered'], true) ? $order->quantity : 0,
                'stockout_before_delivery' => $order->inventory?->stock <= 0 ? 1 : 0,
                'reorder_success' => in_array($order->status, ['shipped', 'in_transit', 'delivered'], true) ? 1 : 0,
            ]);

        if ($rows->isNotEmpty()) {
            return $rows->values()->all();
        }

        return Inventory::query()->get()->map(fn(Inventory $item) => [
            'order_id' => $item->id,
            'product_id' => $item->id,
            'supplier_id' => 1,
            'order_date' => now()->subDays(7)->toDateString(),
            'quantity_ordered' => max($item->threshold * 2, 1),
            'quantity_received' => max($item->threshold * 2, 1),
            'stockout_before_delivery' => $item->stock <= 0 ? 1 : 0,
            'reorder_success' => 1,
        ])->values()->all();
    }

    private function get(string $endpoint): array
    {
        $response = Http::timeout(90)->get($this->baseUrl() . $endpoint);

        if (!$response->successful()) {
            throw new \RuntimeException($response->json('detail') ?? 'AI service request failed.');
        }

        return $response->json();
    }

    private function post(string $endpoint, array $payload): array
    {
        $response = Http::timeout(180)->post($this->baseUrl() . $endpoint, $payload);

        if (!$response->successful()) {
            throw new \RuntimeException($response->json('detail') ?? 'AI service request failed.');
        }

        return $response->json();
    }

    private function normalizeModelName(?string $modelName): ?string
    {
        return match ($modelName) {
            'decision_tree', 'random_forest', 'xgboost', 'lstm' => $modelName,
            default => null,
        };
    }
}
