<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'name', 'address', 'lat', 'lng', 'radius',
    'work_start_time', 'work_end_time', 'geojson', 'status',
])]
class Office extends Model
{
    public const STATUS_ACTIVE = 1;
    public const STATUS_DISABLED = 2;

    public const STATUS_LABELS = [
        self::STATUS_ACTIVE   => 'Active',
        self::STATUS_DISABLED => 'Disabled',
    ];

    protected function casts(): array
    {
        return [
            'lat'     => 'decimal:8',
            'lng'     => 'decimal:8',
            'geojson' => 'array',
        ];
    }

    public function attendances(): HasMany { return $this->hasMany(Attendance::class); }
    public function leaves(): HasMany      { return $this->hasMany(Leave::class); }

    public function scopeFilter(Builder $query, array $f): Builder
    {
        return $query
            ->when($f['status'] ?? null, fn ($q, $v) => $q->where('status', $v))
            ->when($f['search'] ?? null, fn ($q, $v) => $q->where(function ($q) use ($v) {
                $q->where('name', 'like', "%{$v}%")
                  ->orWhere('address', 'like', "%{$v}%");
            }));
    }
}