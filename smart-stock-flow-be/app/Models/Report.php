<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class Report extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'type',
        'format',
        'schedule',
        'parameters',
        'file_path',
        'status',
        'last_run',
        'next_run',
        'recipients',
    ];

    protected $casts = [
        'parameters' => 'array',
        'recipients' => 'array',
        'last_run' => 'datetime',
        'next_run' => 'datetime',
        'created_at' => 'datetime',
        'updated_at' => 'datetime'
    ];
}
