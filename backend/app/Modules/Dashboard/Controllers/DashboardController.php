<?php

namespace App\Modules\Dashboard\Controllers;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Project;
use App\Models\Task;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class DashboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $timezone = $user->getOrCreateSettings()->timezone ?? 'Asia/Makassar';

        $nowLocal = Carbon::now($timezone);
        $todayStart = $nowLocal->copy()->startOfDay()->utc();
        $todayEnd = $nowLocal->copy()->endOfDay()->utc();
        $upcomingEnd = $nowLocal->copy()->addDays(7)->endOfDay()->utc();

        $activeTasksBase = Task::query()->where('user_id', $user->id)->active();

        $stats = [
            'active_tasks' => (clone $activeTasksBase)->where('status', '!=', 'completed')->count(),
            'today_tasks' => (clone $activeTasksBase)
                ->where('status', '!=', 'completed')
                ->whereBetween('due_date', [$todayStart, $todayEnd])
                ->count(),
            'completed_tasks' => (clone $activeTasksBase)->where('status', 'completed')->count(),
            'overdue_tasks' => (clone $activeTasksBase)->overdue()->count(),
            'active_projects' => Project::query()
                ->where('user_id', $user->id)
                ->active()
                ->whereIn('status', ['planning', 'active'])
                ->count(),
            'upcoming_deadlines' => (clone $activeTasksBase)
                ->where('status', '!=', 'completed')
                ->whereNotNull('due_date')
                ->whereBetween('due_date', [$todayEnd, $upcomingEnd])
                ->count(),
        ];

        $priorities = (clone $activeTasksBase)
            ->where('status', '!=', 'completed')
            ->whereIn('priority', ['urgent', 'high'])
            ->with(['category:id,name,color', 'project:id,name,color'])
            ->orderByRaw("CASE priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 ELSE 2 END")
            ->orderBy('due_date')
            ->limit(6)
            ->get();

        $todayTasks = (clone $activeTasksBase)
            ->whereBetween('due_date', [$todayStart, $todayEnd])
            ->with(['category:id,name,color', 'project:id,name,color'])
            ->orderByRaw("CASE WHEN status = 'completed' THEN 1 ELSE 0 END")
            ->orderBy('due_date')
            ->limit(8)
            ->get();

        $upcomingDeadlines = (clone $activeTasksBase)
            ->where('status', '!=', 'completed')
            ->whereNotNull('due_date')
            ->where('due_date', '>=', $todayStart)
            ->where('due_date', '<=', $upcomingEnd)
            ->with(['category:id,name,color', 'project:id,name,color'])
            ->orderBy('due_date')
            ->limit(6)
            ->get();

        $activeProjects = Project::query()
            ->where('user_id', $user->id)
            ->active()
            ->whereIn('status', ['planning', 'active'])
            ->with('category:id,name,color')
            ->withCount([
                'tasks as active_tasks_count' => fn ($q) => $q->whereNull('archived_at'),
                'tasks as completed_tasks_count' => fn ($q) => $q->whereNull('archived_at')->where('status', 'completed'),
            ])
            ->orderByDesc('updated_at')
            ->limit(5)
            ->get();

        // 7-day productivity trend (created vs completed)
        $productivity = [];
        for ($i = 6; $i >= 0; $i--) {
            $day = $nowLocal->copy()->subDays($i);
            $dayStart = $day->copy()->startOfDay()->utc();
            $dayEnd = $day->copy()->endOfDay()->utc();

            $productivity[] = [
                'date' => $day->format('Y-m-d'),
                'label' => $day->translatedFormat('D, d M'),
                'completed' => (clone $activeTasksBase)
                    ->where('status', 'completed')
                    ->whereBetween('completed_at', [$dayStart, $dayEnd])
                    ->count(),
                'created' => (clone $activeTasksBase)
                    ->whereBetween('created_at', [$dayStart, $dayEnd])
                    ->count(),
            ];
        }

        $recentActivities = ActivityLog::query()
            ->where('user_id', $user->id)
            ->orderByDesc('created_at')
            ->limit(10)
            ->get();

        return response()->json([
            'timezone' => $timezone,
            'stats' => $stats,
            'priorities' => $priorities,
            'today_tasks' => $todayTasks,
            'upcoming_deadlines' => $upcomingDeadlines,
            'active_projects' => $activeProjects,
            'productivity' => $productivity,
            'recent_activities' => $recentActivities,
        ]);
    }
}
