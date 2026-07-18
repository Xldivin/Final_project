<?php

namespace App\Http\Controllers;

use App\Models\Supplier;
use App\Models\CommunicationLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

class SupplierController extends Controller
{
    public function index(Request $request)
    {
        $query = Supplier::query()
            ->withCount([
                'reorders as active_orders' => fn($query) => $query->whereIn('status', ['approved', 'accepted', 'shipped', 'in_transit']),
                'reorders as total_orders',
            ]);

        if ($this->isSupplierUser()) {
            $supplierId = $this->currentSupplierId();

            if (!$supplierId) {
                return response()->json(['data' => [], 'total' => 0]);
            }

            $query->where('id', $supplierId);
        }

        if ($request->has('search')) {
            $search = $request->search;
            $query->where(function($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('contact_person', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%");
            });
        }

        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        $suppliers = $query->paginate($request->get('per_page', 15));

        return response()->json($suppliers);
    }

    public function show($id)
    {
        $this->authorizeSupplier($id);

        $supplier = Supplier::with(['reorders' => function($query) {
            $query->latest()->limit(10);
        }])->findOrFail($id);

        return response()->json($supplier);
    }

    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'contact_person' => 'required|string|max:255',
            'email' => 'nullable|email|unique:suppliers',
            'phone' => 'nullable|string|max:20',
            'address' => 'nullable|string',
            'city' => 'nullable|string|max:255',
            'country' => 'nullable|string|max:255',
            'status' => 'in:active,inactive,preferred,under_review'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $data = $validator->validated();
        $data['email'] = $data['email'] ?? $this->generatePendingEmail($data['name']);

        $supplier = Supplier::create($data);

        return response()->json([
            'message' => 'Supplier created successfully',
            'supplier' => $supplier
        ], 201);
    }

    public function update(Request $request, $id)
    {
        $supplier = Supplier::findOrFail($id);

        $validator = Validator::make($request->all(), [
            'name' => 'sometimes|required|string|max:255',
            'contact_person' => 'sometimes|required|string|max:255',
            'email' => 'sometimes|required|email|unique:suppliers,email,' . $id,
            'phone' => 'nullable|string|max:20',
            'address' => 'nullable|string',
            'city' => 'nullable|string|max:255',
            'country' => 'nullable|string|max:255',
            'rating' => 'sometimes|numeric|min:0|max:5',
            'on_time_delivery' => 'sometimes|numeric|min:0|max:100',
            'quality_score' => 'sometimes|numeric|min:0|max:100',
            'status' => 'sometimes|in:active,inactive,preferred,under_review'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $supplier->update($request->all());

        return response()->json([
            'message' => 'Supplier updated successfully',
            'supplier' => $supplier
        ]);
    }

    public function destroy($id)
    {
        $supplier = Supplier::findOrFail($id);
        $supplier->delete();

        return response()->json([
            'message' => 'Supplier deleted successfully'
        ]);
    }

    public function performance($id)
    {
        $this->authorizeSupplier($id);

        $supplier = Supplier::findOrFail($id);

        $performance = [
            'supplier' => $supplier,
            'metrics' => [
                'rating' => $supplier->rating,
                'on_time_delivery' => $supplier->on_time_delivery,
                'quality_score' => $supplier->quality_score,
                'total_orders' => $supplier->total_orders,
                'active_orders' => $supplier->active_orders
            ],
            'recent_orders' => $supplier->reorders()->latest()->limit(5)->get(),
            'performance_trend' => $this->calculatePerformanceTrend($supplier)
        ];

        return response()->json($performance);
    }

    public function performanceMetrics()
    {
        $suppliers = Supplier::query()
            ->withCount([
                'reorders as active_orders' => fn($query) => $query->whereIn('status', ['approved', 'accepted', 'shipped', 'in_transit']),
                'reorders as total_orders',
            ])
            ->get();

        if ($this->isSupplierUser()) {
            $suppliers = $suppliers->where('id', $this->currentSupplierId())->values();
        }
        $totalSuppliers = $suppliers->count();

        return response()->json([
            'total_suppliers' => $totalSuppliers,
            'active_suppliers' => $suppliers->whereIn('status', ['active', 'preferred'])->count(),
            'preferred_suppliers' => $suppliers->where('status', 'preferred')->count(),
            'average_rating' => round((float) $suppliers->avg('rating'), 1),
            'average_on_time_delivery' => round((float) $suppliers->avg('on_time_delivery')),
            'average_quality_score' => round((float) $suppliers->avg('quality_score')),
            'active_orders' => (int) $suppliers->sum('active_orders'),
            'total_orders' => (int) $suppliers->sum('total_orders'),
        ]);
    }

    public function search(Request $request)
    {
        $request->merge(['per_page' => $request->get('per_page', 10)]);
        return $this->index($request);
    }

    public function categories()
    {
        return response()->json([
            ['id' => 'preferred', 'name' => 'Preferred', 'count' => Supplier::where('status', 'preferred')->count()],
            ['id' => 'active', 'name' => 'Active', 'count' => Supplier::where('status', 'active')->count()],
            ['id' => 'under_review', 'name' => 'Under Review', 'count' => Supplier::where('status', 'under_review')->count()],
            ['id' => 'inactive', 'name' => 'Inactive', 'count' => Supplier::where('status', 'inactive')->count()],
        ]);
    }

    public function orders($id)
    {
        $this->authorizeSupplier($id);

        $supplier = Supplier::findOrFail($id);

        return response()->json(
            $supplier->reorders()
                ->with('inventory:id,name,sku')
                ->latest()
                ->paginate(request()->get('per_page', 10))
        );
    }

    public function communications(Request $request, $id = null)
    {
        $query = CommunicationLog::with(['supplier', 'user']);

        if ($this->isSupplierUser()) {
            $query->where('supplier_id', $this->currentSupplierId());
        }

        if (!$this->isSupplierUser() && $id) {
            $query->where('supplier_id', $id);
        } elseif (!$this->isSupplierUser() && $request->has('supplier_id')) {
            $query->where('supplier_id', $request->supplier_id);
        }

        if ($request->has('type')) {
            $query->where('type', $request->type);
        }

        $communications = $query->orderBy('created_at', 'desc')
                                ->paginate($request->get('per_page', 15));

        return response()->json($communications);
    }

    public function contact(Request $request, $supplierId)
    {
        return $this->addCommunication($request, $supplierId);
    }

    public function addCommunication(Request $request, $supplierId)
    {
        Supplier::findOrFail($supplierId);

        $validator = Validator::make($request->all(), [
            'type' => ['required', Rule::in(['email', 'phone', 'meeting', 'message'])],
            'subject' => 'required|string|max:255',
            'content' => 'nullable|string',
            'status' => ['nullable', Rule::in(['sent', 'received', 'scheduled', 'completed', 'cancelled'])],
            'scheduled_at' => 'nullable|date',
            'metadata' => 'nullable'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $communication = CommunicationLog::create([
            'supplier_id' => $supplierId,
            'user_id' => auth()->id(),
            ...$validator->validated()
        ]);

        return response()->json([
            'message' => 'Communication logged successfully',
            'communication' => $communication->load(['supplier', 'user'])
        ], 201);
    }

    private function calculatePerformanceTrend($supplier)
    {
        // Mock performance trend calculation
        return [
            'last_30_days' => [
                'on_time_delivery' => $supplier->on_time_delivery,
                'quality_score' => $supplier->quality_score,
                'orders_completed' => rand(5, 15)
            ],
            'last_90_days' => [
                'on_time_delivery' => max(0, $supplier->on_time_delivery - rand(1, 5)),
                'quality_score' => max(0, $supplier->quality_score - rand(1, 3)),
                'orders_completed' => rand(15, 45)
            ]
        ];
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

    private function authorizeSupplier($supplierId): void
    {
        if ($this->isSupplierUser() && (int) $supplierId !== $this->currentSupplierId()) {
            abort(403, 'You can only access your own supplier account.');
        }
    }

    private function generatePendingEmail(string $supplierName): string
    {
        $slug = str($supplierName)->slug('-')->limit(40, '')->toString() ?: 'supplier';

        do {
            $email = "{$slug}-" . strtolower(str()->random(6)) . '@pending.local';
        } while (Supplier::where('email', $email)->exists());

        return $email;
    }
}
