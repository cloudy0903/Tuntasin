<?php

namespace App\Modules\Calendar\Controllers;

use App\Http\Controllers\Controller;
use App\Models\ProjectMilestone;
use App\Models\Reminder;
use App\Models\Task;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class CalendarController extends Controller
{
    public function events(Request $request): JsonResponse
    {
        $user = $request->user();
        $timezone = $user->getOrCreateSettings()->timezone ?? 'Asia/Makassar';

        $start = $request->filled('start')
            ? Carbon::parse($request->string('start')->toString(), $timezone)->utc()
            : Carbon::now($timezone)->startOfMonth()->subWeek()->utc();

        $end = $request->filled('end')
            ? Carbon::parse($request->string('end')->toString(), $timezone)->utc()
            : Carbon::now($timezone)->endOfMonth()->addWeek()->utc();

        $taskQuery = Task::query()
            ->where('user_id', $user->id)
            ->active()
            ->where(function ($q) use ($start, $end): void {
                $q->whereBetween('due_date', [$start, $end])
                    ->orWhereBetween('start_date', [$start, $end]);
            })
            ->with(['category:id,name,color', 'project:id,name,color']);

        if ($request->filled('category_id')) {
            $taskQuery->where('category_id', $request->integer('category_id'));
        }

        if ($request->filled('project_id')) {
            $taskQuery->where('project_id', $request->integer('project_id'));
        }

        $taskEvents = $taskQuery->get()->map(function (Task $task) use ($timezone): array {
            $eventStart = ($task->start_date ?? $task->due_date)?->copy()->setTimezone($timezone);
            $eventEnd = $task->due_date?->copy()->setTimezone($timezone);

            return [
                'id' => "task-{$task->id}",
                'entity_type' => 'task',
                'entity_id' => $task->id,
                'title' => $task->title,
                'start' => $eventStart?->toIso8601String(),
                'end' => $eventEnd?->toIso8601String(),
                'allDay' => false,
                'color' => $task->is_overdue
                    ? '#DC2626'
                    : ($task->category?->color ?? '#6D28D9'),
                'extendedProps' => [
                    'status' => $task->status,
                    'priority' => $task->priority,
                    'is_overdue' => $task->is_overdue,
                    'category_name' => $task->category?->name,
                    'project_name' => $task->project?->name,
                ],
            ];
        });

        $milestoneQuery = ProjectMilestone::query()
            ->whereHas('project', function ($q) use ($user, $request): void {
                $q->where('user_id', $user->id)->active();
                if ($request->filled('category_id')) {
                    $q->where('category_id', $request->integer('category_id'));
                }
                if ($request->filled('project_id')) {
                    $q->where('id', $request->integer('project_id'));
                }
            })
            ->whereNotNull('target_date')
            ->whereBetween('target_date', [$start->toDateString(), $end->toDateString()])
            ->with('project:id,name,color');

        $milestoneEvents = $milestoneQuery->get()->map(function (ProjectMilestone $ms): array {
            return [
                'id' => "milestone-{$ms->id}",
                'entity_type' => 'milestone',
                'entity_id' => $ms->id,
                'title' => "[Milestone] {$ms->title}",
                'start' => $ms->target_date?->format('Y-m-d'),
                'allDay' => true,
                'color' => '#059669',
                'extendedProps' => [
                    'status' => $ms->status,
                    'project_id' => $ms->project_id,
                    'project_name' => $ms->project?->name,
                ],
            ];
        });

        $reminderEvents = Reminder::query()
            ->where('user_id', $user->id)
            ->where('is_active', true)
            ->whereIn('status', ['pending', 'sent'])
            ->whereBetween('remind_at', [$start, $end])
            ->with('remindable')
            ->get()
            ->map(function (Reminder $rem) use ($timezone): array {
                $label = $rem->title
                    ?: ($rem->remindable?->title ?? $rem->remindable?->name ?? 'Pengingat');

                return [
                    'id' => "reminder-{$rem->id}",
                    'entity_type' => 'reminder',
                    'entity_id' => $rem->id,
                    'title' => "[Reminder] {$label}",
                    'start' => $rem->remind_at->copy()->setTimezone($timezone)->toIso8601String(),
                    'allDay' => false,
                    'color' => '#D97706',
                    'extendedProps' => [
                        'status' => $rem->status,
                        'reminder_type' => $rem->reminder_type,
                    ],
                ];
            });

        return response()->json([
            'timezone' => $timezone,
            'events' => $taskEvents->concat($milestoneEvents)->concat($reminderEvents)->values(),
        ]);
    }
}
