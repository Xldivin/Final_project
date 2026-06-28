<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class Reorder extends Model
{
    use HasFactory;

    protected $fillable = [
        'order_number',
        'inventory_id',
        'supplier_id',
        'quantity',
        'unit_price',
        'total_amount',
        'status',
        'urgency',
        'notes',
        'expected_delivery',
        'shipping_date',
        'tracking_number',
        'courier_name',
        'actual_delivery',
    ];

    protected $casts = [
        'quantity' => 'integer',
        'unit_price' => 'decimal:2',
        'total_amount' => 'decimal:2',
        'expected_delivery' => 'datetime',
        'shipping_date' => 'datetime',
        'actual_delivery' => 'datetime',
        'created_at' => 'datetime',
        'updated_at' => 'datetime'
    ];

    public function inventory() { return $this->belongsTo(Inventory::class); }
    public function supplier() { return $this->belongsTo(Supplier::class); }
}
