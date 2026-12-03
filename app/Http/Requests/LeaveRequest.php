<?php

namespace App\Http\Requests;

use App\Models\Leave;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class LeaveRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'office_id'  => ['required', 'integer', Rule::exists('offices', 'id')->where('status', 1)],
            'leave_type' => ['required', Rule::in([
                Leave::ANNUAL, Leave::UNPAID, Leave::EMERGENCY, Leave::MATERNAL,
            ])],
            'start_date' => ['required', 'date_format:Y-m-d', 'after_or_equal:today'],
            'end_date'   => ['required', 'date_format:Y-m-d', 'after_or_equal:start_date'],
            'reason'     => ['nullable', 'string', 'max:1000'],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $ignoreId = $this->route('leave'); // set on update, null on create

                $overlaps = Leave::where('user_id', $this->user()->id)
                    ->whereIn('status', [Leave::PENDING, Leave::APPROVED])
                    ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
                    ->where('start_date', '<=', $this->end_date)
                    ->where('end_date', '>=', $this->start_date)
                    ->exists();

                if ($overlaps) {
                    $validator->errors()->add('start_date', 'You already have a leave that overlaps these dates.');
                }
            },
        ];
    }
}