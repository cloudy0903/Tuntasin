<?php

namespace App\Modules\Projects\Requests;

use App\Models\Project;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ProjectRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        $isStore = $this->isMethod('post');
        $userId = $this->user()->id;

        return [
            'name' => [$isStore ? 'required' : 'sometimes', 'string', 'max:160'],
            'description' => ['nullable', 'string'],
            'category_id' => [
                'nullable',
                Rule::exists('categories', 'id')->where('user_id', $userId),
            ],
            'status' => ['sometimes', Rule::in(Project::STATUSES)],
            'priority' => ['sometimes', Rule::in(Project::PRIORITIES)],
            'start_date' => ['nullable', 'date'],
            'target_completion_date' => ['nullable', 'date', 'after_or_equal:start_date'],
            'color' => ['sometimes', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'icon' => ['sometimes', 'string', 'max:50'],
            'notes' => ['nullable', 'string'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Nama proyek wajib diisi.',
            'target_completion_date.after_or_equal' => 'Tanggal target selesai harus sama atau setelah tanggal mulai.',
        ];
    }
}
