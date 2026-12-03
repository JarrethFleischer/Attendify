<?php

namespace App\Http\Requests;

use App\Models\Department;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class DepartmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name'   => [
                'required', 'string', 'max:255',
                Rule::unique('departments', 'name')->ignore($this->route('department')),
            ],
            'status' => ['nullable', Rule::in([Department::STATUS_ACTIVE, Department::STATUS_INACTIVE])],
        ];
    }
}