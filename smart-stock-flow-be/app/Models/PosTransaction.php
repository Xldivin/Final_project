<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PosTransaction extends Model
{
    use HasFactory;

    protected $fillable = [
        'transaction_number',
        'user_id',
        'subtotal',
        'total',
        'paid_amount',
        'change_amount',
        'status',
        'metadata',
    ];

    protected $casts = [
        'subtotal' => 'decimal:2',
        'total' => 'decimal:2',
        'paid_amount' => 'decimal:2',
        'change_amount' => 'decimal:2',
        'metadata' => 'array',
    ];

    public function items()
    {
        return $this->hasMany(PosTransactionItem::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
