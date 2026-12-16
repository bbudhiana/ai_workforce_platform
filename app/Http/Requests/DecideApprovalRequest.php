<?php

namespace App\Http\Requests;

use App\Enums\ApprovalStatus;
use App\Models\Approval;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class DecideApprovalRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'decision' => ['required', Rule::in(['approved', 'rejected'])],
            'note' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /**
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [
            function (Validator $validator) {
                $approval = $this->route('approval');

                if ($approval instanceof Approval && $approval->status !== ApprovalStatus::Pending) {
                    $validator->errors()->add('decision', 'This request has already been decided.');
                }
            },
        ];
    }
}
