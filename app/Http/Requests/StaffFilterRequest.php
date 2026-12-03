<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StaffFilterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // the 'admin' middleware handles access
    }

    public function rules(): array
    {
        return [
            'search'        => ['nullable', 'string', 'max:100'],
            'role'          => ['nullable', 'integer', 'in:1,2,3'],   // 1 Admin, 2 Employee, 3 Super Admin
            'status'        => ['nullable', 'integer', 'in:1,2'],     // 1 Active, 2 Inactive
            'department_id' => ['nullable', 'integer', 'exists:departments,id'],
            'office_id'     => ['nullable', 'integer', 'exists:offices,id'],
            'per_page'      => ['nullable', 'integer', 'min:1', 'max:100'],
        ];
    }
}