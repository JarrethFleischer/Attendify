<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class LeaveFilterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'search'      => ['nullable', 'string', 'max:100'],
            'leave_type'  => ['nullable', 'integer', 'in:1,2,3,4'],
            'status'      => ['nullable', 'integer', 'in:1,2,3'],
            'date_from'   => ['nullable', 'date_format:Y-m-d'],
            'date_to'     => ['nullable', 'date_format:Y-m-d', 'after_or_equal:date_from'],
            'user_id'     => ['nullable', 'integer', 'exists:users,id'], // admin list
            'employee_id' => ['nullable', 'string', 'max:50'],           // admin list, e.g. EMP-J001
            'per_page'    => ['nullable', 'integer', 'min:1', 'max:100'],
        ];
    }
}