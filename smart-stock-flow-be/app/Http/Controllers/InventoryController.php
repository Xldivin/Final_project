<?php

namespace App\Http\Controllers;

use App\Models\Inventory;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class InventoryController extends Controller
{
    public function index(Request $request)
    {
        $query = Inventory::query();

        // Search functionality
        if ($request->has('search')) {
            $search = $request->search;
            $query->where(function($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('sku', 'like', "%{$search}%");
            });
        }

        // Category filter
        if ($request->has('category') && $request->category !== 'all') {
            $query->where('category', $request->category);
        }

        // Stock status filter
        if ($request->has('status')) {
            switch ($request->status) {
                case 'low':
                    $query->whereRaw('stock <= threshold AND stock > threshold * 0.5');
                    break;
                case 'critical':
                    $query->whereRaw('stock <= threshold * 0.5');
                    break;
                case 'optimal':
                    $query->whereRaw('stock > threshold');
                    break;
            }
        }

        $inventory = $query->paginate($request->get('per_page', 15));

        return response()->json($inventory);
    }

    public function show($id)
    {
        $item = Inventory::findOrFail($id);
        return response()->json($item);
    }

    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'sku' => 'nullable|string|unique:inventories',
            'name' => 'required|string|max:255',
            'category' => 'required|string|max:255',
            'stock' => 'required|integer|min:0',
            'threshold' => 'required|integer|min:0',
            'price' => 'required|numeric|min:0',
            'trend' => 'in:up,down,stable',
            'metadata' => 'nullable'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $data = $validator->validated();
        $data['sku'] = $data['sku'] ?? $this->generateSku();

        $item = Inventory::create($data);

        return response()->json([
            'message' => 'Inventory item created successfully',
            'item' => $item
        ], 201);
    }

    public function update(Request $request, $id)
    {
        $item = Inventory::findOrFail($id);

        $validator = Validator::make($request->all(), [
            'sku' => 'sometimes|required|string|unique:inventories,sku,' . $id,
            'name' => 'sometimes|required|string|max:255',
            'category' => 'sometimes|required|string|max:255',
            'stock' => 'sometimes|required|integer|min:0',
            'threshold' => 'sometimes|required|integer|min:0',
            'price' => 'sometimes|required|numeric|min:0',
            'trend' => 'sometimes|in:up,down,stable',
            'metadata' => 'nullable'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $item->update($request->all());

        return response()->json([
            'message' => 'Inventory item updated successfully',
            'item' => $item
        ]);
    }

    public function updatePartial(Request $request, $id)
    {
        $item = Inventory::findOrFail($id);
        $item->update($request->only(['stock', 'threshold', 'price', 'trend']));
        
        return response()->json([
            'message' => 'Inventory item updated successfully',
            'item' => $item
        ]);
    }

    public function partialUpdate(Request $request, $id)
    {
        return $this->updatePartial($request, $id);
    }

    public function destroy($id)
    {
        $item = Inventory::findOrFail($id);
        $item->delete();

        return response()->json([
            'message' => 'Inventory item deleted successfully'
        ]);
    }

    public function import(Request $request)
    {
        $request->validate([
            'file' => 'required|file|mimes:csv,xlsx,xls'
        ]);

        $file = $request->file('file');
        $path = $file->store('imports');

        // Here you would implement the actual import logic
        // For now, just return success
        return response()->json([
            'message' => 'Import queued successfully',
            'file_path' => $path
        ]);
    }

    public function export(Request $request)
    {
        $query = Inventory::query();

        if ($request->has('category')) {
            $query->where('category', $request->category);
        }

        $items = $query->get();

        // Here you would generate CSV/Excel file
        // For now, return JSON
        return response()->json([
            'data' => $items,
            'total' => $items->count()
        ]);
    }

    private function generateSku(): string
    {
        $lastNumber = Inventory::where('sku', 'like', 'PROD%')
            ->pluck('sku')
            ->map(fn($sku) => preg_match('/^PROD(\d+)$/', $sku, $matches) ? (int) $matches[1] : 0)
            ->max();

        $nextNumber = ((int) $lastNumber) + 1;

        do {
            $sku = 'PROD' . str_pad($nextNumber, 3, '0', STR_PAD_LEFT);
            $nextNumber++;
        } while (Inventory::where('sku', $sku)->exists());

        return $sku;
    }
}
