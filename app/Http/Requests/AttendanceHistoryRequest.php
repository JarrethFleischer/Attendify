<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class AttendanceHistoryRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'search'   => ['nullable', 'string', 'max:100'],   // office name
            'status'   => ['nullable', 'integer', 'in:1,2'],   // 1=On Time, 2=Late
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ];
    }
}