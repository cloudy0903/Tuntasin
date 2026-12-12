<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Project extends Model
{
    use SoftDeletes;

    public const STATUSES = ['planning', 'active', 'on_hold', 'completed', 'archived'];
    public const PRIORITIES = ['low', 'medium', 'high', 'urgent'];

    protected $fillable = [
        'user_id',
        'category_id',
        'name',
        'description',
        'status',
        'priority',
        'start_date',
        'target_completion_date',
        'color',
        'icon',
        'notes',
        'archived_at',
    ];

    protected $appends = ['progress'];

    protected function casts(): array
    {
        return [
            'start_date' => 'date:Y-m-d',
            'target_completion_date' => 'date:Y-m-d',
            'archived_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class);
    }

    public function milestones(): HasMany
    {
        return $this->hasMany(ProjectMilestone::class);
    }

    public function attachments(): MorphMany
    {
        return $this->morphMany(Attachment::class, 'attachable');
    }

    public function reminders(): MorphMany
    {
        return $this->morphMany(Reminder::class, 'remindable');
    }

    public function goals(): BelongsToMany
    {
        return $this->belongsToMany(Goal::class, 'goal_project');
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->whereNull('archived_at')->where('status', '!=', 'archived');
    }

    public function getProgressAttribute(): int
    {
        $total = $this->attributes['active_tasks_count']
            ?? $this->tasks()->whereNull('archived_at')->count();

        if ($total === 0) {
            return 0;
        }

        $completed = $this->attributes['completed_tasks_count']
            ?? $this->tasks()->whereNull('archived_at')->where('status', 'completed')->count();

        return (int) round(($completed / $total) * 100);
    }
}
