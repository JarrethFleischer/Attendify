<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'user_id', 'office_id', 'attendance_date',
    'check_in_at', 'check_in_lat', 'check_in_lng',
    'check_out_at', 'check_out_lat', 'check_out_lng',
    'status',
])]
class Attendance extends Model
{
    public const ON_TIME = 1;
    public const LATE = 2;

    public const STATUS_LABELS = [
        self::ON_TIME => 'On Time',
        self::LATE    => 'Late',
    ];

    protected function casts(): array
    {
        return [
            'attendance_date' => 'date',
            'check_in_at'     => 'datetime',
            'check_out_at'    => 'datetime',
        ];
    }

    public function user(): BelongsTo   { return $this->belongsTo(User::class); }
    public function office(): BelongsTo { return $this->belongsTo(Office::class); }

    // Total minutes worked, or null until the user has checked out
    protected function workingMinutes(): Attribute
    {
        return Attribute::get(fn () => $this->check_out_at
            ? (int) floor(abs($this->check_in_at->diffInMinutes($this->check_out_at)))
            : null);
    }

    // e.g. "6h 50m"
    protected function workingDuration(): Attribute
    {
        return Attribute::get(function () {
            $m = $this->working_minutes;

            return $m === null ? null : sprintf('%dh %02dm', intdiv($m, 60), $m % 60);
        });
    }
}