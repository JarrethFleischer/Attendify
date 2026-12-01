<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'user_id', 'office_id', 'leave_type', 'start_date', 'end_date',
    'reason', 'status', 'reviewed_by', 'reviewed_at',
])]
class Leave extends Model
{
    public const ANNUAL = 1;
    public const UNPAID = 2;
    public const EMERGENCY = 3;
    public const MATERNAL = 4;

    public const PENDING = 1;
    public const APPROVED = 2;
    public const REJECTED = 3;

    public const TYPE_LABELS = [
        self::ANNUAL    => 'Annual',
        self::UNPAID    => 'Unpaid',
        self::EMERGENCY => 'Emergency',
        self::MATERNAL  => 'Maternal',
    ];

    public const STATUS_LABELS = [
        self::PENDING  => 'Pending',
        self::APPROVED => 'Approved',
        self::REJECTED => 'Rejected',
    ];

    protected function casts(): array
    {
        return [
            'start_date'  => 'date:Y-m-d',
            'end_date'    => 'date:Y-m-d',
            'reviewed_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo     { return $this->belongsTo(User::class); }
    public function office(): BelongsTo   { return $this->belongsTo(Office::class); }
    public function reviewer(): BelongsTo { return $this->belongsTo(User::class, 'reviewed_by'); }

    /**
     * Shared by the employee list and the admin list.
     */
    public function scopeFilter(Builder $query, array $f, bool $searchEmployee = false): Builder
    {
        return $query
            ->when($f['leave_type'] ?? null, fn ($q, $v) => $q->where('leave_type', $v))
            ->when($f['status'] ?? null, fn ($q, $v) => $q->where('status', $v))
            // any leave that overlaps the requested range
            ->when($f['date_from'] ?? null, fn ($q, $v) => $q->where('end_date', '>=', $v))
            ->when($f['date_to'] ?? null, fn ($q, $v) => $q->where('start_date', '<=', $v))
            ->when($f['search'] ?? null, function ($q, $v) use ($searchEmployee) {
                $q->where(function ($q) use ($v, $searchEmployee) {
                    $q->where('reason', 'like', "%{$v}%");

                    if ($searchEmployee) {
                        $q->orWhereHas('user', fn ($u) => $u
                            ->where('first_name', 'like', "%{$v}%")
                            ->orWhere('last_name', 'like', "%{$v}%")
                            ->orWhere('email', 'like', "%{$v}%")
                            ->orWhere('employee_id', 'like', "%{$v}%"));
                    }
                });
            });
    }
}