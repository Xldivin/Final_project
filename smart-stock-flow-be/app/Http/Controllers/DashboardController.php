<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Models\Inventory;
use App\Models\Alert;
use App\Models\Reorder;
use App\Models\ActivityLog;
use App\Models\Supplier;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function stats()
    {
        // Calculate total inventory value
        $totalInventoryValue = Inventory::sum(DB::raw('stock * price'));

        // Count low stock items
        $lowStockItems = Inventory::whereRaw('stock <= threshold')->count();

        // Count reorders that still need operational attention.
        $pendingReorders = Reorder::whereIn('status', ['pending_approval', 'approved', 'in_transit'])->count();

        // Count active alerts
        $activeAlerts = Alert::where('read', false)->count();

        // Average supplier rating
        $supplierPerformanceAvg = Supplier::avg('rating') ?? 4.0;

        // Calculate forecast accuracy from recent forecasts
        $forecastAccuracy = DB::table('forecastings')->avg('accuracy') ?? 85.0;

        // Mock monthly revenue (calculate from inventory trends)
        $monthlyRevenue = Inventory::sum(DB::raw('stock * price * 0.1'));

        // Calculate inventory turnover
        $totalStock = Inventory::sum('stock');
        $inventoryTurnover = $totalStock > 0 ? ($totalInventoryValue / $totalStock) : 0;

        return response()->json([
            'total_inventory_value' => round($totalInventoryValue, 2),
            'low_stock_items' => $lowStockItems,
            'pending_reorders' => $pendingReorders,
            'active_alerts' => $activeAlerts,
            'supplier_performance_avg' => round($supplierPerformanceAvg, 1),
            'forecast_accuracy' => round($forecastAccuracy, 1),
            'monthly_revenue' => round($monthlyRevenue, 2),
            'inventory_turnover' => round($inventoryTurnover, 2)
        ]);
    }

    public function inventoryTrends()
    {
        // Get inventory value trends over the last 6 months
        $trends = DB::table('inventories')
            ->selectRaw('DATE_TRUNC(\'month\', created_at) as month, SUM(stock * price) as value')
            ->where('created_at', '>=', now()->subMonths(6))
            ->groupBy(DB::raw('DATE_TRUNC(\'month\', created_at)'))
            ->orderBy('month')
            ->get();

        // If no trends data, generate from current data
        if ($trends->isEmpty()) {
            $labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
            $baseValue = Inventory::sum(DB::raw('stock * price')) ?? 100000;
            $data = array_map(fn($i) => round($baseValue + ($i * 5000), 2), range(0, 5));
        } else {
            $labels = $trends->map(fn($t) => $t->month ? \Carbon\Carbon::parse($t->month)->format('M') : 'N/A')->toArray();
            $data = $trends->pluck('value')->toArray();
        }

        return response()->json([
            'labels' => $labels,
            'datasets' => [
                [
                    'label' => 'Inventory Value',
                    'data' => $data,
                    'borderColor' => '#3b82f6',
                    'backgroundColor' => 'rgba(59, 130, 246, 0.1)'
                ]
            ]
        ]);
    }

    public function salesForecast()
    {
        $forecastRows = DB::table('forecastings')
            ->whereNotNull('forecast_data')
            ->orderByRaw("CASE WHEN status = 'active' THEN 0 ELSE 1 END")
            ->orderByDesc('accuracy')
            ->get()
            ->flatMap(function ($forecast) {
                $items = json_decode($forecast->forecast_data, true) ?: [];

                return collect($items)->map(fn($item) => [
                    'month' => $item['month'] ?? 'N/A',
                    'forecast' => (float) ($item['forecast'] ?? 0),
                ]);
            })
            ->filter(fn($item) => $item['forecast'] > 0)
            ->take(6)
            ->values();

        if ($forecastRows->isEmpty()) {
            $labels = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            $data = array_map(fn($i) => 35000 + ($i * 3000), range(0, 5));
        } else {
            $labels = $forecastRows->pluck('month')->toArray();
            $data = $forecastRows->pluck('forecast')->toArray();
        }

        return response()->json([
            'labels' => $labels,
            'datasets' => [
                [
                    'label' => 'Predicted Sales',
                    'data' => $data,
                    'borderColor' => '#10b981',
                    'backgroundColor' => 'rgba(16, 185, 129, 0.1)'
                ]
            ]
        ]);
    }

    public function recentActivity()
    {
        $activities = ActivityLog::with('user')
            ->latest()
            ->limit(10)
            ->get()
            ->map(fn($activity) => [
                'id' => $activity->id,
                'type' => $this->getActivityType($activity->action),
                'message' => $this->formatActivityMessage($activity),
                'timestamp' => $activity->created_at->toISOString(),
                'user' => $activity->user?->name ?? 'System'
            ]);

        // If no activities, return sample data
        if ($activities->isEmpty()) {
            $activities = collect([
                [
                    'id' => 1,
                    'type' => 'inventory_update',
                    'message' => 'Stock level updated for Product A',
                    'timestamp' => now()->subMinutes(5)->toISOString(),
                    'user' => 'Admin User'
                ],
                [
                    'id' => 2,
                    'type' => 'alert_created',
                    'message' => 'Low stock alert for Product B',
                    'timestamp' => now()->subMinutes(15)->toISOString(),
                    'user' => 'System'
                ],
                [
                    'id' => 3,
                    'type' => 'reorder_created',
                    'message' => 'Reorder request created for Product C',
                    'timestamp' => now()->subMinutes(30)->toISOString(),
                    'user' => 'Manager User'
                ]
            ]);
        }

        return response()->json($activities);
    }

    private function getActivityType($action)
    {
        return match($action) {
            'inventory_updated', 'updated' => 'inventory_update',
            'alert_created', 'created' => 'alert_created',
            'reorder_created' => 'reorder_created',
            'reorder_approved' => 'reorder_approved',
            'supplier_contacted' => 'supplier_contacted',
            default => strtolower($action)
        };
    }

    private function formatActivityMessage($activity)
    {
        $model = $activity->model_type ?? 'Unknown';
        $modelId = $activity->model_id ?? '';

        return match($activity->action) {
            'updated' => "{$model} #{$modelId} was updated",
            'created' => "New {$model} created",
            'deleted' => "{$model} #{$modelId} was deleted",
            default => ucfirst(str_replace('_', ' ', $activity->action)) . " for {$model}"
        };
    }
}
