<?php

namespace App\Http\Controllers;

use App\Models\Forecasting;
use App\Models\Inventory;
use App\Services\AiForecastingService;
use Illuminate\Http\Request;

class ForecastingController extends Controller
{
    public function __construct(private AiForecastingService $aiService)
    {
    }

    public function summary()
    {
        return $this->index();
    }

    public function index()
    {
        $aiMetrics = $this->safeAiMetrics();
        $metrics = collect($aiMetrics['metrics'] ?? [])->filter(fn($metric) => is_array($metric) && isset($metric['mape']));

        $summary = [
            'total_models' => $metrics->count() ?: Forecasting::count(),
            'active_models' => $metrics->count() ?: Forecasting::where('status', 'active')->count(),
            'average_accuracy' => $metrics->isNotEmpty()
                ? round($metrics->avg(fn($metric) => $this->accuracyFromMape((float) $metric['mape'])), 2)
                : Forecasting::avg('accuracy'),
            'last_updated' => Forecasting::max('last_trained')
        ];

        return response()->json($summary);
    }

    public function models()
    {
        $aiMetrics = $this->safeAiMetrics();

        $validAiMetrics = collect($aiMetrics['metrics'] ?? [])->filter(fn($metric) => is_array($metric) && isset($metric['mape']));

        if ($validAiMetrics->isNotEmpty()) {
            return response()->json($validAiMetrics->map(function ($metric, $name) use ($aiMetrics) {
                $mape = (float) ($metric['mape'] ?? 0);
                $storedModel = Forecasting::where('model_type', $name)->latest()->first();

                return [
                    'id' => $storedModel?->id ?? crc32((string) $name),
                    'name' => ucwords(str_replace('_', ' ', (string) $name)),
                    'type' => $name,
                    'accuracy' => $this->accuracyFromMape($mape),
                    'mape' => round($mape, 2),
                    'last_trained' => $storedModel?->last_trained ?? Forecasting::max('last_trained'),
                    'status' => 'active',
                ];
            })->values());
        }

        $models = Forecasting::all()->map(function ($model) {
            return [
                'id' => $model->id,
                'name' => $model->model_name,
                'type' => $model->model_type,
                'accuracy' => $model->accuracy,
                'mape' => $model->mape,
                'last_trained' => $model->last_trained,
                'status' => $model->status
            ];
        });

        return response()->json($models);
    }

    public function show($id)
    {
        $model = Forecasting::find($id) ?? Forecasting::latest()->firstOrFail();
        return response()->json($model);
    }

    public function modelDetails($id)
    {
        return $this->show($id);
    }

    public function run(Request $request)
    {
        @set_time_limit(300);

        $request->validate([
            'model_type' => 'nullable|in:decision_tree,random_forest,xgboost,arima,lstm,prophet',
            'product_id' => 'nullable|exists:inventories,id',
            'horizon_days' => 'nullable|integer|min:1|max:365',
            'parameters' => 'nullable|array'
        ]);

        $product = $request->filled('product_id')
            ? Inventory::findOrFail($request->integer('product_id'))
            : Inventory::orderBy('id')->firstOrFail();

        $horizonDays = $request->integer('horizon_days', 30);
        $modelType = $this->normalizeAiModel($request->input('model_type'));

        try {
            $result = $this->aiService->forecast($product->id, $horizonDays, $modelType);
        } catch (\Throwable) {
            $this->aiService->train(false);
            $result = $this->aiService->forecast($product->id, $horizonDays, $modelType);
        }

        $recommendation = $this->aiService->smartReorder(
            $product->id,
            $product->stock,
            null,
            $horizonDays,
            $modelType
        );

        $forecastData = collect($result['daily_forecast'] ?? [])->map(fn($point) => [
            'month' => $point['date'] ?? null,
            'forecast' => $point['forecast_demand'] ?? 0,
        ])->all();

        $forecast = Forecasting::updateOrCreate(['model_type' => $result['model'] ?? $modelType ?? 'best'], [
            'model_name' => ucwords(str_replace('_', ' ', $result['model'] ?? $modelType ?? 'best')) . ' Model',
            'accuracy' => $this->accuracyFromMetrics($result['model'] ?? $modelType),
            'mape' => $this->mapeFromMetrics($result['model'] ?? $modelType),
            'forecast_data' => $forecastData,
            'last_trained' => now(),
            'status' => 'active',
            'configuration' => [
                ...($request->parameters ?? []),
                'product_id' => $product->id,
                'horizon_days' => $horizonDays,
                'recommendation' => $recommendation,
            ]
        ]);

        return response()->json([
            'message' => 'Forecast generated successfully',
            'forecast_id' => $forecast->id,
            'forecast' => $result,
            'recommendation' => $recommendation,
            'model' => $forecast
        ]);
    }

    public function forecast(Request $request)
    {
        return $this->run($request);
    }

    public function trainModel(Request $request)
    {
        @set_time_limit(300);

        $request->validate([
            'include_lstm' => 'nullable|boolean',
        ]);

        $result = $this->aiService->train($request->boolean('include_lstm', false));
        collect($result['metrics'] ?? [])
            ->filter(fn($metric) => is_array($metric) && isset($metric['mape']))
            ->each(function ($metric, $modelType) {
                Forecasting::updateOrCreate(
                    ['model_type' => $modelType],
                    [
                        'model_name' => ucwords(str_replace('_', ' ', (string) $modelType)) . ' Model',
                        'accuracy' => $this->accuracyFromMape((float) ($metric['mape'] ?? 0)),
                        'mape' => round((float) ($metric['mape'] ?? 0), 2),
                        'forecast_data' => [],
                        'last_trained' => now(),
                        'status' => 'active',
                        'configuration' => [
                            'mae' => $metric['mae'] ?? null,
                            'rmse' => $metric['rmse'] ?? null,
                            'r2' => $metric['r2'] ?? null,
                        ],
                    ]
                );
            });

        return response()->json([
            'message' => 'AI models trained successfully',
            ...$result,
        ]);
    }

    public function predictDemand(Request $request)
    {
        return $this->run($request);
    }

    public function accuracyMetrics()
    {
        $aiMetrics = $this->safeAiMetrics();

        $validAiMetrics = collect($aiMetrics['metrics'] ?? [])->filter(fn($metric) => is_array($metric) && isset($metric['mape']));

        if ($validAiMetrics->isNotEmpty()) {
            return response()->json($validAiMetrics->map(fn($metric, $name) => [
                'id' => crc32((string) $name),
                'model_name' => ucwords(str_replace('_', ' ', (string) $name)),
                'model_type' => $name,
                'accuracy' => $this->accuracyFromMape((float) ($metric['mape'] ?? 0)),
                'mape' => round((float) ($metric['mape'] ?? 0), 2),
                'status' => 'active',
                'last_trained' => Forecasting::max('last_trained'),
            ])->values());
        }

        return response()->json(
            Forecasting::orderByDesc('accuracy')
                ->get(['id', 'model_name', 'model_type', 'accuracy', 'mape', 'status', 'last_trained'])
        );
    }

    public function historicalData()
    {
        $models = Forecasting::whereNotNull('forecast_data')->get();

        return response()->json($models->flatMap(function ($model) {
            return collect($model->forecast_data ?? [])->map(fn($item) => [
                'model' => $model->model_type,
                'month' => $item['month'] ?? null,
                'forecast' => $item['forecast'] ?? null,
            ]);
        })->values());
    }

    public function smartReorder(Request $request)
    {
        $request->validate([
            'product_id' => 'required|exists:inventories,id',
            'supplier_id' => 'nullable|exists:suppliers,id',
            'horizon_days' => 'nullable|integer|min:1|max:365',
            'model_type' => 'nullable|in:decision_tree,random_forest,xgboost,arima,lstm,prophet',
        ]);

        $product = Inventory::findOrFail($request->integer('product_id'));

        return response()->json($this->aiService->smartReorder(
            $product->id,
            $product->stock,
            $request->integer('supplier_id') ?: null,
            $request->integer('horizon_days', 30),
            $this->normalizeAiModel($request->input('model_type')),
        ));
    }

    public function seasonality($period = null)
    {
        $data = [
            ['month' => 'Jan', 'index' => 0.85, 'label' => 'Low'],
            ['month' => 'Feb', 'index' => 0.78, 'label' => 'Low'],
            ['month' => 'Mar', 'index' => 1.05, 'label' => 'Normal'],
            ['month' => 'Apr', 'index' => 0.95, 'label' => 'Normal'],
            ['month' => 'May', 'index' => 1.12, 'label' => 'High'],
            ['month' => 'Jun', 'index' => 1.28, 'label' => 'High'],
            ['month' => 'Jul', 'index' => 1.35, 'label' => 'Peak'],
            ['month' => 'Aug', 'index' => 1.42, 'label' => 'Peak'],
            ['month' => 'Sep', 'index' => 1.15, 'label' => 'High'],
            ['month' => 'Oct', 'index' => 1.02, 'label' => 'Normal'],
            ['month' => 'Nov', 'index' => 1.18, 'label' => 'High'],
            ['month' => 'Dec', 'index' => 0.85, 'label' => 'Low']
        ];

        return response()->json($data);
    }

    private function safeAiMetrics(): array
    {
        try {
            return $this->aiService->metrics();
        } catch (\Throwable) {
            return [];
        }
    }

    private function normalizeAiModel(?string $modelType): ?string
    {
        return match ($modelType) {
            'decision_tree', 'random_forest', 'xgboost', 'lstm' => $modelType,
            default => null,
        };
    }

    private function mapeFromMetrics(?string $modelType): float
    {
        $metrics = collect($this->safeAiMetrics()['metrics'] ?? [])
            ->filter(fn($metric) => is_array($metric) && isset($metric['mape']))
            ->all();
        $model = $modelType ?: array_key_first($metrics);

        return round((float) data_get($metrics, "{$model}.mape", 10), 2);
    }

    private function accuracyFromMetrics(?string $modelType): float
    {
        return $this->accuracyFromMape($this->mapeFromMetrics($modelType));
    }

    private function accuracyFromMape(float $mape): float
    {
        return round(min(99.5, max(0, 100 - $mape)), 2);
    }
}
