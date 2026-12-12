<?php

namespace App\Modules\Reports\Services;

use App\Models\Category;
use App\Models\Goal;
use App\Models\Project;
use App\Models\Task;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

class ReportService
{
    /**
     * @param  array<string, mixed>  $filters
     * @return array<string, mixed>
     */
    public function build(User $user, array $filters = []): array
    {
        $timezone = $user->getOrCreateSettings()->timezone ?? 'Asia/Makassar';
        $period = in_array($filters['period'] ?? 'weekly', ['daily', 'weekly', 'monthly'], true)
            ? (string) ($filters['period'] ?? 'weekly')
            : 'weekly';

        $defaultDays = match ($period) {
            'daily' => 6,
            'monthly' => 89,
            default => 29,
        };

        $dateFromLocal = ! empty($filters['date_from'])
            ? Carbon::parse((string) $filters['date_from'], $timezone)->startOfDay()
            : Carbon::now($timezone)->subDays($defaultDays)->startOfDay();

        $dateToLocal = ! empty($filters['date_to'])
            ? Carbon::parse((string) $filters['date_to'], $timezone)->endOfDay()
            : Carbon::now($timezone)->endOfDay();

        if ($dateFromLocal->gt($dateToLocal)) {
            [$dateFromLocal, $dateToLocal] = [$dateToLocal->copy()->startOfDay(), $dateFromLocal->copy()->endOfDay()];
        }

        $dateFromUtc = $dateFromLocal->copy()->utc();
        $dateToUtc = $dateToLocal->copy()->utc();

        $taskQuery = Task::query()
            ->where('user_id', $user->id)
            ->active()
            ->whereBetween('created_at', [$dateFromUtc, $dateToUtc])
            ->with(['category:id,name,color', 'project:id,name,color']);

        if (! empty($filters['category_id'])) {
            $taskQuery->where('category_id', (int) $filters['category_id']);
        }
        if (! empty($filters['project_id'])) {
            $taskQuery->where('project_id', (int) $filters['project_id']);
        }
        if (! empty($filters['status']) && $filters['status'] !== 'all') {
            $taskQuery->where('status', (string) $filters['status']);
        }
        if (! empty($filters['priority']) && $filters['priority'] !== 'all') {
            $taskQuery->where('priority', (string) $filters['priority']);
        }

        /** @var Collection<int, Task> $tasks */
        $tasks = $taskQuery->orderByDesc('created_at')->get();

        $totalTasks = $tasks->count();
        $completedTasks = $tasks->where('status', 'completed')->count();
        $inProgressTasks = $tasks->where('status', 'in_progress')->count();
        $overdueCollection = $tasks->filter(fn (Task $t) => $t->is_overdue)->values();
        $overdueCount = $overdueCollection->count();
        $completionRate = $totalTasks > 0 ? (int) round(($completedTasks / $totalTasks) * 100) : 0;

        // Productivity series grouped by period
        $series = $this->buildProductivitySeries($tasks, $dateFromLocal, $dateToLocal, $period, $timezone);

        // Category distribution
        $categories = Category::where('user_id', $user->id)->get()->keyBy('id');
        $categoryDistribution = $tasks
            ->groupBy(fn (Task $t) => $t->category_id ?? 0)
            ->map(function (Collection $group, $catId) use ($categories): array {
                $cat = $categories->get($catId);

                return [
                    'category_id' => $cat?->id,
                    'name' => $cat?->name ?? 'Tanpa Kategori',
                    'color' => $cat?->color ?? '#94A3B8',
                    'total' => $group->count(),
                    'completed' => $group->where('status', 'completed')->count(),
                ];
            })
            ->sortByDesc('total')
            ->values()
            ->all();

        // Project progress
        $projectQuery = Project::query()
            ->where('user_id', $user->id)
            ->active()
            ->withCount([
                'tasks as active_tasks_count' => fn ($q) => $q->whereNull('archived_at'),
                'tasks as completed_tasks_count' => fn ($q) => $q->whereNull('archived_at')->where('status', 'completed'),
            ]);

        if (! empty($filters['category_id'])) {
            $projectQuery->where('category_id', (int) $filters['category_id']);
        }
        if (! empty($filters['project_id'])) {
            $projectQuery->where('id', (int) $filters['project_id']);
        }
        if (! empty($filters['priority']) && $filters['priority'] !== 'all') {
            $projectQuery->where('priority', (string) $filters['priority']);
        }

        $projects = $projectQuery->orderBy('name')->get()->map(fn (Project $p): array => [
            'id' => $p->id,
            'name' => $p->name,
            'status' => $p->status,
            'priority' => $p->priority,
            'progress' => $p->progress,
            'active_tasks_count' => (int) ($p->active_tasks_count ?? 0),
            'completed_tasks_count' => (int) ($p->completed_tasks_count ?? 0),
            'target_completion_date' => $p->target_completion_date?->format('Y-m-d'),
        ])->values()->all();

        // Goal achievement
        $goals = Goal::query()
            ->where('user_id', $user->id)
            ->active()
            ->orderByRaw('target_date IS NULL, target_date ASC')
            ->get();

        $totalGoals = $goals->count();
        $completedGoals = $goals->where('status', 'completed')->count();
        $avgGoalProgress = $totalGoals > 0 ? (int) round($goals->avg('progress')) : 0;

        $goalAchievement = $goals->map(fn (Goal $g): array => [
            'id' => $g->id,
            'title' => $g->title,
            'goal_type' => $g->goal_type,
            'status' => $g->status,
            'progress' => $g->progress,
            'target_date' => $g->target_date?->format('Y-m-d'),
        ])->values()->all();

        return [
            'filters' => [
                'period' => $period,
                'date_from' => $dateFromLocal->format('Y-m-d'),
                'date_to' => $dateToLocal->format('Y-m-d'),
                'category_id' => ! empty($filters['category_id']) ? (int) $filters['category_id'] : null,
                'project_id' => ! empty($filters['project_id']) ? (int) $filters['project_id'] : null,
                'status' => $filters['status'] ?? 'all',
                'priority' => $filters['priority'] ?? 'all',
                'timezone' => $timezone,
            ],
            'summary' => [
                'total_tasks' => $totalTasks,
                'completed_tasks' => $completedTasks,
                'in_progress_tasks' => $inProgressTasks,
                'overdue_tasks' => $overdueCount,
                'completion_rate' => $completionRate,
                'active_projects' => count($projects),
                'total_goals' => $totalGoals,
                'completed_goals' => $completedGoals,
                'avg_goal_progress' => $avgGoalProgress,
            ],
            'productivity_series' => $series,
            'category_distribution' => $categoryDistribution,
            'project_progress' => $projects,
            'goal_achievement' => $goalAchievement,
            'overdue_tasks' => $overdueCollection->take(20)->map(fn (Task $t): array => [
                'id' => $t->id,
                'title' => $t->title,
                'priority' => $t->priority,
                'status' => $t->status,
                'due_date' => $t->due_date?->copy()->setTimezone($timezone)->format('d/m/Y H:i'),
                'category' => $t->category?->name,
                'project' => $t->project?->name,
            ])->all(),
            'tasks' => $tasks->map(fn (Task $t): array => [
                'id' => $t->id,
                'title' => $t->title,
                'status' => $t->status,
                'priority' => $t->priority,
                'is_overdue' => $t->is_overdue,
                'category' => $t->category?->name ?? '-',
                'project' => $t->project?->name ?? '-',
                'due_date' => $t->due_date?->copy()->setTimezone($timezone)->format('d/m/Y H:i') ?? '-',
                'created_at' => $t->created_at?->copy()->setTimezone($timezone)->format('d/m/Y') ?? '-',
            ])->all(),
        ];
    }

    /**
     * @param  Collection<int, Task>  $tasks
     * @return array<int, array{label: string, created: int, completed: int}>
     */
    private function buildProductivitySeries(
        Collection $tasks,
        Carbon $from,
        Carbon $to,
        string $period,
        string $timezone
    ): array {
        $buckets = [];
        $cursor = $from->copy();

        $keyFormat = match ($period) {
            'monthly' => 'Y-m',
            'weekly' => 'o-\WW',
            default => 'Y-m-d',
        };

        $labelFormat = match ($period) {
            'monthly' => 'M Y',
            'weekly' => '\MW',
            default => 'd M',
        };

        while ($cursor->lte($to) && count($buckets) < 60) {
            $key = $cursor->format($keyFormat);
            if (! isset($buckets[$key])) {
                $buckets[$key] = [
                    'label' => $period === 'weekly' ? 'W'.$cursor->format('W') : $cursor->format($labelFormat),
                    'created' => 0,
                    'completed' => 0,
                ];
            }

            if ($period === 'monthly') {
                $cursor->addMonth()->startOfMonth();
            } elseif ($period === 'weekly') {
                $cursor->addWeek()->startOfWeek();
            } else {
                $cursor->addDay();
            }
        }

        foreach ($tasks as $task) {
            $createdKey = $task->created_at?->copy()->setTimezone($timezone)->format($keyFormat);
            if ($createdKey && isset($buckets[$createdKey])) {
                $buckets[$createdKey]['created']++;
            }

            if ($task->status === 'completed' && $task->completed_at) {
                $completedKey = $task->completed_at->copy()->setTimezone($timezone)->format($keyFormat);
                if (isset($buckets[$completedKey])) {
                    $buckets[$completedKey]['completed']++;
                }
            }
        }

        return array_values($buckets);
    }
}
