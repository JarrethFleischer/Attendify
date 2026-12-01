<?php

namespace App\Http\Resources;

use App\Models\User;
use App\Support\DateFormat;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'           => $this->id,
            'employee_id'  => $this->employee_id,
            'first_name'   => $this->first_name,
            'last_name'    => $this->last_name,
            'full_name'    => trim("{$this->first_name} {$this->last_name}"),
            'dob'          => DateFormat::date($this->dob),
            'phone'        => $this->phone,
            'email'        => $this->email,
            'role'         => User::ROLE_LABELS[$this->role] ?? null,
            'status'       => User::STATUS_LABELS[$this->status] ?? null,
            'department'   => $this->whenLoaded('department', fn () => $this->department ? [
                'id'   => $this->department->id,
                'name' => $this->department->name,
            ] : null),
            'office'       => $this->whenLoaded('office', fn () => $this->office ? [
                'id'   => $this->office->id,
                'name' => $this->office->name,
            ] : null),
            'leaves_count' => $this->whenCounted('leaves'),
        ];
    }
}