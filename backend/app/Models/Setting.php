<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Setting extends Model
{
    protected $fillable = [
        'user_id',
        'language',
        'timezone',
        'date_format',
        'time_format',
        'theme',
        'notification_preferences',
        'reminder_defaults',
    ];

    protected function casts(): array
    {
        return [
            'notification_preferences' => 'array',
            'reminder_defaults' => 'array',
        ];
    }

    public static function defaultAttributes(): array
    {
        return [
            'language' => 'id',
            'timezone' => 'Asia/Makassar',
            'date_format' => 'DD/MM/YYYY',
            'time_format' => '24h',
            'theme' => 'light',
            'notification_preferences' => [
                'in_app' => true,
                'upcoming_deadline' => true,
                'overdue_task' => true,
                'project_milestone' => true,
            ],
            'reminder_defaults' => [
                'lead_minutes' => 30,
                'default_channel' => 'in_app',
            ],
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
