<?php

namespace App\Http\Requests;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreEmployeeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // the 'admin' middleware handles access
    }

    public function rules(): array
    {
        return [
            'first_name'    => ['required', 'string', 'max:255'],
            'last_name'     => ['required', 'string', 'max:255'],
            'dob'           => ['required', 'date', 'before:today'],
            'email'         => ['required', 'email', 'max:255', 'unique:users,email'],
            'phone'         => ['required', 'string', 'max:20'],
            'department_id' => ['required', 'integer', Rule::exists('departments', 'id')->where('status', 1)],
            'office_id'     => ['required', 'integer', Rule::exists('offices', 'id')->where('status', 1)],
            // only a Super Admin may create admins
            'role'          => ['nullable', Rule::in(
                $this->user()->isSuperAdmin()
                    ? [User::ROLE_ADMIN, User::ROLE_EMPLOYEE]
                    : [User::ROLE_EMPLOYEE]
            )],
        ];
    }
}