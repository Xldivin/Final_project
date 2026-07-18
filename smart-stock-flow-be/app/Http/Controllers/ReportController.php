<?php

namespace App\Http\Controllers;

use App\Models\Report;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Storage;

class ReportController extends Controller
{
    public function index(Request $request)
    {
        $query = Report::query();

        if ($request->has('type')) {
            $query->where('type', $request->type);
        }

        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        if ($request->has('date_from')) {
            $query->whereDate('created_at', '>=', $request->date_from);
        }

        if ($request->has('date_to')) {
            $query->whereDate('created_at', '<=', $request->date_to);
        }

        $reports = $query->orderBy('created_at', 'desc')
                         ->paginate($request->get('per_page', 15));

        return response()->json($reports);
    }

    public function show($id)
    {
        $report = Report::findOrFail($id);
        return response()->json($report);
    }

    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'type' => 'required|in:inventory,sales,supplier,forecast,reorder',
            'format' => 'required|in:pdf,excel,csv',
            'schedule' => 'required|in:manual,daily,weekly,monthly,quarterly',
            'parameters' => 'nullable',
            'recipients' => 'nullable'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $data = $request->all();
        $data['status'] = 'pending';

        if ($data['schedule'] !== 'manual') {
            $data['next_run'] = $this->calculateNextRun($data['schedule']);
        }

        $report = Report::create($data);

        return response()->json([
            'message' => 'Report created successfully',
            'report' => $report
        ], 201);
    }

    public function run($id)
    {
        $report = Report::findOrFail($id);

        // Update status to running
        $report->update(['status' => 'running']);

        // Here you would trigger the actual report generation
        // For now, simulate completion
        $report->update([
            'status' => 'completed',
            'last_run' => now(),
            'file_path' => 'reports/' . $report->id . '.' . $report->format
        ]);

        return response()->json([
            'message' => 'Report generation started',
            'report' => $report
        ]);
    }

    public function generate(Request $request, $type)
    {
        $validator = Validator::make(['type' => $type, ...$request->all()], [
            'type' => 'required|in:inventory,sales,supplier,forecast,reorder',
            'name' => 'nullable|string|max:255',
            'format' => 'nullable|in:pdf,excel,csv',
            'parameters' => 'nullable',
            'recipients' => 'nullable',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $data = $validator->validated();
        $report = Report::create([
            'name' => $data['name'] ?? ucfirst($type) . ' Report',
            'type' => $type,
            'format' => $data['format'] ?? 'pdf',
            'schedule' => 'manual',
            'parameters' => $data['parameters'] ?? [],
            'recipients' => $data['recipients'] ?? [],
            'status' => 'running',
        ]);

        return $this->completeReport($report);
    }

    public function update(Request $request, $id)
    {
        $report = Report::findOrFail($id);

        $validator = Validator::make($request->all(), [
            'name' => 'sometimes|required|string|max:255',
            'type' => 'sometimes|required|in:inventory,sales,supplier,forecast,reorder',
            'format' => 'sometimes|required|in:pdf,excel,csv',
            'schedule' => 'sometimes|required|in:manual,daily,weekly,monthly,quarterly',
            'parameters' => 'nullable',
            'recipients' => 'nullable',
            'status' => 'sometimes|required|in:pending,running,completed,failed'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $data = $validator->validated();
        if (isset($data['schedule']) && $data['schedule'] !== 'manual') {
            $data['next_run'] = $this->calculateNextRun($data['schedule']);
        }

        $report->update($data);

        return response()->json([
            'message' => 'Report updated successfully',
            'report' => $report
        ]);
    }

    public function destroy($id)
    {
        Report::findOrFail($id)->delete();

        return response()->json([
            'message' => 'Report deleted successfully'
        ]);
    }

    public function schedule(Request $request, $id)
    {
        $report = Report::findOrFail($id);

        $validator = Validator::make($request->all(), [
            'schedule' => 'required|in:daily,weekly,monthly,quarterly',
            'recipients' => 'nullable',
            'parameters' => 'nullable',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $data = $validator->validated();
        $data['next_run'] = $this->calculateNextRun($data['schedule']);

        $report->update($data);

        return response()->json([
            'message' => 'Report scheduled successfully',
            'report' => $report
        ]);
    }

    public function templates()
    {
        $templates = [
            [
                'id' => 1,
                'name' => 'Inventory Valuation',
                'description' => 'Complete stock valuation by category and location',
                'type' => 'inventory'
            ],
            [
                'id' => 2,
                'name' => 'Sales Trend Analysis',
                'description' => 'Historical sales trends with seasonal patterns',
                'type' => 'sales'
            ],
            [
                'id' => 3,
                'name' => 'Supplier Scorecard',
                'description' => 'Performance metrics for all suppliers',
                'type' => 'supplier'
            ],
            [
                'id' => 4,
                'name' => 'Demand Forecast Report',
                'description' => 'AI-generated demand predictions',
                'type' => 'forecast'
            ],
            [
                'id' => 5,
                'name' => 'Stock Movement Log',
                'description' => 'Detailed record of all inventory movements',
                'type' => 'inventory'
            ],
            [
                'id' => 6,
                'name' => 'Reorder Recommendations',
                'description' => 'Suggested reorders based on forecasts',
                'type' => 'reorder'
            ]
        ];

        return response()->json($templates);
    }

    public function scheduled()
    {
        $scheduled = Report::where('schedule', '!=', 'manual')
            ->where('status', '!=', 'failed')
            ->orderBy('next_run')
            ->get();

        return response()->json($scheduled);
    }

    public function createScheduled(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'type' => 'required|in:inventory,sales,supplier,forecast,reorder',
            'format' => 'required|in:pdf,excel,csv',
            'schedule' => 'required|in:daily,weekly,monthly,quarterly',
            'parameters' => 'nullable',
            'recipients' => 'required'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $data = $request->all();
        $data['status'] = 'pending';
        $data['next_run'] = $this->calculateNextRun($data['schedule']);

        $report = Report::create($data);

        return response()->json([
            'message' => 'Scheduled report created successfully',
            'report' => $report
        ], 201);
    }

    public function updateScheduled(Request $request, $id)
    {
        $report = Report::findOrFail($id);

        $validator = Validator::make($request->all(), [
            'name' => 'sometimes|required|string|max:255',
            'schedule' => 'sometimes|required|in:daily,weekly,monthly,quarterly',
            'parameters' => 'nullable',
            'recipients' => 'sometimes|required',
            'status' => 'sometimes|in:pending,running,completed,failed'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $data = $request->all();
        if (isset($data['schedule'])) {
            $data['next_run'] = $this->calculateNextRun($data['schedule']);
        }

        $report->update($data);

        return response()->json([
            'message' => 'Scheduled report updated successfully',
            'report' => $report
        ]);
    }

    public function deleteScheduled($id)
    {
        $report = Report::findOrFail($id);
        $report->delete();

        return response()->json([
            'message' => 'Scheduled report deleted successfully'
        ]);
    }

    public function download($id)
    {
        $report = Report::findOrFail($id);

        if (!$report->file_path || !Storage::exists($report->file_path)) {
            $this->writeReportFile($report);
            $report->refresh();
        }

        ActivityLog::create([
            'user_id' => auth()->id(),
            'action' => 'report_downloaded',
            'model_type' => Report::class,
            'model_id' => $report->id,
            'description' => auth()->user()?->name . " downloaded {$report->name}.",
            'new_values' => [
                'report_name' => $report->name,
                'type' => $report->type,
                'format' => $report->format,
                'file_path' => $report->file_path,
            ],
            'ip_address' => request()->ip(),
            'user_agent' => request()->userAgent(),
        ]);

        $extension = $report->format === 'excel' ? 'xlsx' : $report->format;

        return Storage::download($report->file_path, $report->name . '.' . $extension);
    }

    private function calculateNextRun($schedule)
    {
        $now = now();

        switch ($schedule) {
            case 'daily':
                return $now->addDay();
            case 'weekly':
                return $now->next('Monday');
            case 'monthly':
                return $now->addMonth()->startOfMonth();
            case 'quarterly':
                $currentQuarter = ceil($now->month / 3);
                $nextQuarter = $currentQuarter == 4 ? 1 : $currentQuarter + 1;
                $nextYear = $currentQuarter == 4 ? $now->year + 1 : $now->year;
                return now()->setYear($nextYear)->setMonth(($nextQuarter * 3) - 2)->startOfMonth();
            default:
                return $now;
        }
    }

    private function completeReport(Report $report)
    {
        $this->writeReportFile($report);

        $report->update([
            'status' => 'completed',
            'last_run' => now(),
        ]);

        return response()->json([
            'message' => 'Report generated successfully',
            'report' => $report
        ]);
    }

    private function writeReportFile(Report $report): void
    {
        $extension = $report->format === 'excel' ? 'xlsx' : $report->format;
        $path = 'reports/' . $report->id . '.' . $extension;
        $content = $this->buildReportContent($report);

        Storage::put($path, $content);
        $report->update(['file_path' => $path]);
    }

    private function buildReportContent(Report $report): string
    {
        $rows = [
            ['Report Name', $report->name],
            ['Type', $report->type],
            ['Format', $report->format],
            ['Schedule', $report->schedule],
            ['Status', $report->status],
            ['Generated At', now()->toDateTimeString()],
        ];

        if ($report->format === 'csv' || $report->format === 'excel') {
            return collect($rows)
                ->map(fn($row) => implode(',', array_map(fn($value) => '"' . str_replace('"', '""', $value) . '"', $row)))
                ->implode("\n");
        }

        return "Smart Stock Flow Report\n\n" . collect($rows)
            ->map(fn($row) => "{$row[0]}: {$row[1]}")
            ->implode("\n");
    }
}
