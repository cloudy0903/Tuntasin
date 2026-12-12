<?php

namespace App\Modules\Settings\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateSettingsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'language' => ['sometimes', Rule::in(['id', 'en'])],
            'timezone' => ['sometimes', 'timezone:all'],
            'date_format' => ['sometimes', Rule::in(['DD/MM/YYYY', 'YYYY-MM-DD', 'MM/DD/YYYY'])],
            'time_format' => ['sometimes', Rule::in(['24h', '12h'])],
            'theme' => ['sometimes', Rule::in(['light', 'dark', 'system'])],
            'notification_preferences' => ['sometimes', 'array'],
            'notification_preferences.in_app' => ['sometimes', 'boolean'],
            'notification_preferences.upcoming_deadline' => ['sometimes', 'boolean'],
            'notification_preferences.overdue_task' => ['sometimes', 'boolean'],
            'notification_preferences.project_milestone' => ['sometimes', 'boolean'],
            'reminder_defaults' => ['sometimes', 'array'],
            'reminder_defaults.lead_minutes' => ['sometimes', 'integer', 'min:5', 'max:10080'],
            'reminder_defaults.default_channel' => ['sometimes', Rule::in(['in_app'])],
        ];
    }
}
