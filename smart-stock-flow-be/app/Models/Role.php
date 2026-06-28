<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class Role extends Model
{
    use HasFactory;

    protected $fillable = [
        'name', 'description', 'permissions', 'is_default'
    ];

    protected $casts = [
        'permissions' => 'json',
        'is_default' => 'boolean'
    ];

    public function users() { return $this->hasMany(User::class); }
}
