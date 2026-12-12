<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Goal extends Model
{
    use SoftDeletes;

    public const TYPES = ['short_term', 'long_term'];
    public const STATUSES = ['not_started', 'in_progress', 'completed', 'on_hold', 'cancelled'];

    protected $fillable = [
        'user_id',
        'title',
        'description',
        'goal_type',
        'start_date',
        'target_date',
        'status',
        'progress',
        'notes',
        'completed_at',
        'archived_at',
    ];

    protected function casts(): array
    {
        return [
            'start_date' => 'date:Y-m-d',
            'target_date' => 'date:Y-m-d',
            'progress' => 'integer',
            'completed_at' => 'datetime',
            'archived_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function milestones(): HasMany
    {
        return $this->hasMany(GoalMilestone::class)->orderBy('sort_order')->orderBy('id');
    }

    public function projects(): BelongsToMany
    {
        return $this->belongsToMany(Project::class, 'goal_project');
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->whereNull('archived_at');
    }

    public function recalculateProgressFromMilestones(): void
    {
        $total = $this->milestones()->count();
        if ($total === 0) {
            return;
        }

        $completed = $this->milestones()->where('is_completed', true)->count();
        $percent = (int) round(($completed / $total) * 100);

        $this->progress = $percent;
        if ($percent === 100 && $this->status !== 'completed') {
            $this->status = 'completed';
            $this->completed_at = now();
        } elseif ($percent > 0 && $percent < 100 && $this->status === 'not_started') {
            $this->status = 'in_progress';
        } elseif ($percent < 100 && $this->status === 'completed') {
            $this->status = 'in_progress';
            $this->completed_at = null;
        }

        $this->save();
    }
}
