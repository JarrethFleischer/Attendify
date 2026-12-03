<?php

namespace App\Http\Resources;

use App\Models\Attendance;
use App\Support\DateFormat;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AttendanceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'               => $this->id,
            'date'             => DateFormat::date($this->attendance_date),
            'office'           => $this->whenLoaded('office', fn () => [
                'id'   => $this->office->id,
                'name' => $this->office->name,
            ]),
            'status'           => Attendance::STATUS_LABELS[$this->status] ?? null,
            'check_in_at'      => DateFormat::dateTime($this->check_in_at),
            'check_in_lat'     => (float) $this->check_in_lat,
            'check_in_lng'     => (float) $this->check_in_lng,
            'check_out_at'     => DateFormat::dateTime($this->check_out_at),
            'check_out_lat'    => $this->check_out_lat !== null ? (float) $this->check_out_lat : null,
            'check_out_lng'    => $this->check_out_lng !== null ? (float) $this->check_out_lng : null,
            'working_minutes'  => $this->working_minutes,   // 410
            'working_duration' => $this->working_duration,  // "6h 50m"
        ];
    }
}