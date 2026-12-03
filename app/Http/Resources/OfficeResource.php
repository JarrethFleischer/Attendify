<?php

namespace App\Http\Resources;

use App\Models\Office;
use App\Support\DateFormat;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OfficeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'              => $this->id,
            'name'            => $this->name,
            'address'         => $this->address,
            'lat'             => (float) $this->lat,
            'lng'             => (float) $this->lng,
            'radius'          => $this->radius,
            'work_start_time' => DateFormat::time($this->work_start_time),
            'work_end_time'   => DateFormat::time($this->work_end_time),
            'geojson'         => $this->geojson,
            'status'          => Office::STATUS_LABELS[$this->status] ?? null,
            'created_at'      => DateFormat::dateTime($this->created_at),
            'updated_at'      => DateFormat::dateTime($this->updated_at),
        ];
    }
}