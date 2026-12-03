<?php

namespace App\Http\Resources;

use App\Models\Attendance;
use App\Support\DateFormat;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AdminAttendanceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'          => $this->id,
            'employee_id' => $this->user->employee_id,
            'name'        => trim("{$this->user->first_name} {$this->user->last_name}"),
            'department'  => $this->user->department?->name,
            'created_at'  => DateFormat::dateTime($this->created_at),
            'check_in'    => DateFormat::time($this->check_in_at),
            'check_out'   => DateFormat::time($this->check_out_at),   // null until checked out
            'duration'    => $this->working_duration,                 // "6h 50m", null until checked out
            'location'    => (float) $this->check_in_lat . ',' . (float) $this->check_in_lng,
            'status'      => Attendance::STATUS_LABELS[$this->status] ?? null,
        ];
    }
}