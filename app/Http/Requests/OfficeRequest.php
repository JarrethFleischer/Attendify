<?php

namespace App\Http\Requests;

use App\Models\Office;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class OfficeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name'            => ['required', 'string', 'max:255'],
            'address'         => ['required', 'string', 'max:500'],
            'lat'             => ['required', 'numeric', 'between:-90,90'],
            'lng'             => ['required', 'numeric', 'between:-180,180'],
            'radius'          => ['required', 'integer', 'min:10', 'max:1000'], // metres
            'work_start_time' => ['required', 'date_format:H:i'],
            'work_end_time'   => ['required', 'date_format:H:i', 'after:work_start_time'],
            'geojson'         => ['nullable', 'array'],
            'status'          => ['nullable', Rule::in([Office::STATUS_ACTIVE, Office::STATUS_DISABLED])],
        ];
    }
}