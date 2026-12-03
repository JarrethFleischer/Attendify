<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'first_name'    => ['sometimes', 'required', 'string', 'max:255'],
            'last_name'     => ['sometimes', 'required', 'string', 'max:255'],
            'dob'           => ['sometimes', 'required', 'date', 'before:today'],
            'email'         => [
                'sometimes', 'required', 'email', 'max:255',
                Rule::unique('users', 'email')->ignore($this->user()->id),
            ],
            'phone'         => ['sometimes', 'required', 'string', 'max:20'],
            'department_id' => ['sometimes', 'required', 'integer', Rule::exists('departments', 'id')->where('status', 1)],
        ];
    }
}