<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

class Reminder extends Model
{
    public const TYPES = ['task', 'deadline', 'project', 'milestone'];
    public const STATUSES = ['pending', 'processing', 'sent', 'cancelled', 'failed'];
    public const CHANNELS = ['in_app'];

    protected $fillable = [
        'user_id',
        'remindable_type',
        'remindable_id',
        'reminder_type',
        'title',
        'message',
        'remind_at',
        'status',
        'channel',
        'is_active',
        'sent_at',
        'last_error',
    ];

    protected function casts(): array
    {
        return [
            'remind_at' => 'datetime',
            'sent_at' => 'datetime',
            'is_active' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function remindable(): MorphTo
    {
        return $this->morphTo();
    }

    public function scopeDue(Builder $query): Builder
    {
        return $query->where('status', 'pending')
            ->where('is_active', true)
            ->where('remind_at', '<=', now());
    }
}
