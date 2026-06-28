<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class NotificationRule extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'description',
        'trigger_type',
        'conditions',
        'channels',
        'recipients',
        'enabled',
    ];

    protected $casts = [
        'conditions' => 'array',
        'channels' => 'array',
        'recipients' => 'array',
        'enabled' => 'boolean',
    ];
}
