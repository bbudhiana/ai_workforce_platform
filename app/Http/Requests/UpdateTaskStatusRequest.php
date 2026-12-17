<?php

namespace App\Http\Requests;

use App\Enums\TaskStatus;
use App\Models\Task;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateTaskStatusRequest extends FormRequest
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
            'status' => ['required', Rule::enum(TaskStatus::class)],
        ];
    }

    /**
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [
            function (Validator $validator) {
                $task = $this->route('task');
                $status = TaskStatus::tryFrom((string) $this->input('status'));

                if ($task instanceof Task && $status && ! $task->status->canTransitionTo($status)) {
                    $validator->errors()->add(
                        'status',
                        "A task cannot move from {$task->status->value} to {$status->value}.",
                    );
                }
            },
        ];
    }
}
