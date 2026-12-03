<?php

namespace App\Http\Resources;

use App\Models\Department;
use App\Support\DateFormat;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DepartmentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'         => $this->id,
            'name'       => $this->name,
            'status'     => Department::STATUS_LABELS[$this->status] ?? null,
            'created_at' => DateFormat::dateTime($this->created_at),
            'updated_at' => DateFormat::dateTime($this->updated_at),
        ];
    }
}