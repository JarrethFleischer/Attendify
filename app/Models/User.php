<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Str;
use Laravel\Sanctum\HasApiTokens;

#[Fillable([
    'employee_id', 'first_name', 'last_name', 'dob', 'email', 'phone',
    'department_id', 'office_id', 'password', 'role', 'status',
])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    public const ROLE_ADMIN = 1;
    public const ROLE_EMPLOYEE = 2;
    public const ROLE_SUPER_ADMIN = 3;

    public const STATUS_ACTIVE = 1;
    public const STATUS_INACTIVE = 2;

    public const ROLE_LABELS = [
        self::ROLE_ADMIN       => 'Admin',
        self::ROLE_EMPLOYEE    => 'Employee',
        self::ROLE_SUPER_ADMIN => 'Super Admin',
    ];

    public const STATUS_LABELS = [
        self::STATUS_ACTIVE   => 'Active',
        self::STATUS_INACTIVE => 'Inactive',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'dob'               => 'date',
            'password'          => 'hashed',
        ];
    }

    // Admin or Super Admin: both can use the admin routes
    public function isAdmin(): bool
    {
        return in_array($this->role, [self::ROLE_ADMIN, self::ROLE_SUPER_ADMIN], true);
    }

    public function isSuperAdmin(): bool
    {
        return $this->role === self::ROLE_SUPER_ADMIN;
    }

    public function isActive(): bool
    {
        return $this->status === self::STATUS_ACTIVE;
    }

    public function attendances(): HasMany   { return $this->hasMany(Attendance::class); }
    public function leaves(): HasMany        { return $this->hasMany(Leave::class); }
    public function activityLogs(): HasMany  { return $this->hasMany(UserActivityLog::class); }
    public function department(): BelongsTo  { return $this->belongsTo(Department::class); }
    public function office(): BelongsTo      { return $this->belongsTo(Office::class); }

    /**
     * EMP-J001, EMP-J002 ... : the first letter of the first name, then a running number per letter.
     * Uses the highest existing number, so deleted ids are never reused.
     */
    public static function generateEmployeeId(string $firstName): string
    {
        $letter = Str::upper(Str::substr(Str::ascii(trim($firstName)), 0, 1));
        if (! preg_match('/^[A-Z]$/', $letter)) {
            $letter = 'X';
        }

        $prefix = "EMP-{$letter}";

        $last = static::where('employee_id', 'like', $prefix . '%')
            ->orderByRaw('CAST(SUBSTRING(employee_id, 6) AS UNSIGNED) DESC')
            ->value('employee_id');

        $next = $last ? ((int) substr($last, 5)) + 1 : 1;

        return $prefix . str_pad((string) $next, 3, '0', STR_PAD_LEFT);
    }
}