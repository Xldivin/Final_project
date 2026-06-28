<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class Inventory extends Model
{
    use HasFactory;

    protected $fillable = [
        'sku', 'name', 'category', 'stock', 'threshold', 'price', 'trend', 'metadata'
    ];

    protected $casts = [
        'stock' => 'integer',
        'threshold' => 'integer',
        'price' => 'decimal:2',
        'metadata' => 'json'
    ];

    public function reorders() { return $this->hasMany(Reorder::class); }
}
