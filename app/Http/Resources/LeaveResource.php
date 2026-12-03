<?php

namespace App\Http\Resources;

use App\Models\Leave;
use App\Models\User;
use App\Support\DateFormat;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LeaveResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'         => $this->id,
            'user_id'    => $this->user_id,
            'leave_type' => Leave::TYPE_LABELS[$this->leave_type] ?? null,
            'start_date' => DateFormat::date($this->start_date),
            'end_date'   => DateFormat::date($this->end_date),
            'days'       => (int) abs($this->start_date->diffInDays($this->end_date)) + 1,
            'reason'     => $this->reason,
            'status'     => Leave::STATUS_LABELS[$this->status] ?? null,

            'office'   => $this->whenLoaded('office', fn () => [
                'id'   => $this->office->id,
                'name' => $this->office->name,
            ]),
            'employee' => $this->whenLoaded('user', fn () => [
                'id'          => $this->user->id,
                'employee_id' => $this->user->employee_id,
                'name'        => trim("{$this->user->first_name} {$this->user->last_name}"),
                'email'       => $this->user->email,
                'role'        => User::ROLE_LABELS[$this->user->role] ?? null,
            ]),
            'can_review' => $this->whenLoaded('user', function () use ($request) {
                $viewer = $request->user();

                return $viewer
                    && $viewer->isAdmin()
                    && $this->status === Leave::PENDING
                    && $this->user_id !== $viewer->id
                    && ($this->user->role === User::ROLE_EMPLOYEE || $viewer->isSuperAdmin());
            }),
            'reviewed_by' => $this->whenLoaded('reviewer', fn () => $this->reviewer
                ? trim("{$this->reviewer->first_name} {$this->reviewer->last_name}")
                : null),
            'reviewed_at' => DateFormat::dateTime($this->reviewed_at),
            'created_at'  => DateFormat::dateTime($this->created_at),
        ];
    }
}