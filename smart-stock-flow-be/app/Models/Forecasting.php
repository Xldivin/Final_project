<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class Forecasting extends Model
{
    use HasFactory;

    protected $fillable = [
        'model_name',
        'model_type',
        'accuracy',
        'mape',
        'forecast_data',
        'last_trained',
        'status',
        'configuration',
    ];

    protected $casts = [
        'accuracy' => 'float',
        'mape' => 'float',
        'forecast_data' => 'array',
        'last_trained' => 'datetime',
        'configuration' => 'array',
    ];
}
