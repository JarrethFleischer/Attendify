<?php

namespace App\Support;

use Illuminate\Support\Carbon;

class DateFormat
{
    /** 25 Nov 2026 */
    public static function date($value): ?string
    {
        return $value ? Carbon::parse($value)->format('d M Y') : null;
    }

    /** 3:25 PM  (accepts "15:25:00" or "15:25") */
    public static function time($value): ?string
    {
        return $value ? Carbon::parse($value)->format('g:i A') : null;
    }

    /** 25 Nov 2026, 3:25 PM */
    public static function dateTime($value): ?string
    {
        return $value ? Carbon::parse($value)->format('d M Y, g:i A') : null;
    }
}