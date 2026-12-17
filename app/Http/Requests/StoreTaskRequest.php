<?php

namespace App\Http\Requests;

use App\Enums\AgentStatus;
use App\Enums\TaskPriority;
use App\Enums\TaskStatus;
use App\Models\Agent;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreTaskRequest extends FormRequest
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
            'title' => ['required', 'string', 'max:160'],
            'description' => ['nullable', 'string', 'max:2000'],
            'agentId' => ['required', 'string', Rule::exists('agents', 'id')],
            'project' => ['nullable', 'string', 'max:80'],
            'priority' => ['required', Rule::enum(TaskPriority::class)],
            'due' => ['nullable', 'string', 'max:40'],
            'status' => ['nullable', Rule::enum(TaskStatus::class)],
            'source' => ['nullable', Rule::in(['founder', 'agent'])],
        ];
    }

    /**
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [
            function (Validator $validator) {
                $agentId = $this->input('agentId');
                $agent = is_string($agentId) ? Agent::find($agentId) : null;

                if ($agent && $agent->status === AgentStatus::Paused) {
                    $validator->errors()->add(
                        'agentId',
                        "{$agent->name} is paused. Activate {$agent->name} before assigning new work.",
                    );
                }
            },
        ];
    }
}
