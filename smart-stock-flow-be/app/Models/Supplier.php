<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class Supplier extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'contact_person',
        'email',
        'phone',
        'address',
        'city',
        'country',
        'rating',
        'on_time_delivery',
        'quality_score',
        'total_orders',
        'active_orders',
        'status',
        'performance_metrics',
    ];

    protected $casts = [
        'rating' => 'float',
        'on_time_delivery' => 'float',
        'quality_score' => 'float',
        'total_orders' => 'integer',
        'active_orders' => 'integer',
        'performance_metrics' => 'array',
    ];

    public function reorders() { return $this->hasMany(Reorder::class); }
    public function communications() { return $this->hasMany(CommunicationLog::class); }
}
