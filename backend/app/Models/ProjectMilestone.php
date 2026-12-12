<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphMany;

class ProjectMilestone extends Model
{
    public const STATUSES = ['pending', 'completed'];

    protected $fillable = [
        'project_id',
        'title',
        'description',
        'target_date',
        'status',
        'completed_at',
    ];

    protected function casts(): array
    {
        return [
            'target_date' => 'date:Y-m-d',
            'completed_at' => 'datetime',
        ];
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function reminders(): MorphMany
    {
        return $this->morphMany(Reminder::class, 'remindable');
    }
}
