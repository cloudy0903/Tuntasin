<?php

namespace App\Modules\Tasks\Controllers;

use App\Http\Controllers\Controller;
use App\Models\Tag;
use App\Models\Task;
use App\Modules\ActivityLogs\Services\ActivityLogService;
use App\Modules\Tasks\Requests\TaskRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class TaskController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $timezone = $user->getOrCreateSettings()->timezone ?? 'Asia/Makassar';

        $query = Task::query()
            ->where('user_id', $user->id)
            ->active()
            ->with(['category:id,name,color,icon', 'project:id,name,color,status', 'subtasks', 'tags'])
            ->withCount([
                'subtasks',
                'subtasks as completed_subtasks_count' => fn ($q) => $q->where('is_completed', true),
                'attachments',
            ]);

        $view = $request->string('view', 'all')->toString();
        $todayStart = Carbon::now($timezone)->startOfDay()->utc();
        $todayEnd = Carbon::now($timezone)->endOfDay()->utc();

        match ($view) {
            'my_day' => $query->where('status', '!=', 'completed')
                ->whereBetween('due_date', [$todayStart, $todayEnd]),
            'upcoming' => $query->where('status', '!=', 'completed')
                ->whereNotNull('due_date')
                ->where('due_date', '>', $todayEnd),
            'overdue' => $query->overdue(),
            'completed' => $query->where('status', 'completed'),
            'inbox' => $query->whereNull('project_id')->where('status', '!=', 'completed'),
            default => null,
        };

        if ($request->filled('project_id')) {
            $query->where('project_id', $request->integer('project_id'));
        }

        if ($request->filled('category_id')) {
            $query->where('category_id', $request->integer('category_id'));
        }

        if ($request->filled('priority')) {
            $query->where('priority', $request->string('priority')->toString());
        }

        if ($request->filled('status')) {
            $query->where('status', $request->string('status')->toString());
        }

        if ($request->filled('search')) {
            $term = '%'.$request->string('search')->trim()->toString().'%';
            $query->where(function ($q) use ($term): void {
                $q->where('title', 'like', $term)
                    ->orWhere('description', 'like', $term)
                    ->orWhere('notes', 'like', $term);
            });
        }

        $perPage = min(max($request->integer('per_page', 25), 5), 100);
        $tasks = $query
            ->orderByRaw("CASE WHEN status = 'completed' THEN 1 ELSE 0 END")
            ->orderByRaw('CASE WHEN due_date IS NULL THEN 1 ELSE 0 END')
            ->orderBy('due_date')
            ->orderByDesc('id')
            ->paginate($perPage);

        return response()->json($tasks);
    }

    public function store(TaskRequest $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validated();
        $tagNames = $data['tags'] ?? null;
        unset($data['tags']);

        $data['user_id'] = $user->id;
        $data['priority'] = $data['priority'] ?? 'medium';
        $data['status'] = $data['status'] ?? 'not_started';
        if ($data['status'] === 'completed') {
            $data['completed_at'] = now();
        }

        $task = DB::transaction(function () use ($data, $tagNames, $user): Task {
            $task = Task::create($data);
            if ($tagNames !== null) {
                $this->syncTags($task, $user->id, $tagNames);
            }

            ActivityLogService::record(
                $user->id,
                'task_created',
                'task',
                $task->id,
                "Membuat tugas: {$task->title}"
            );

            return $task;
        });

        return response()->json([
            'message' => 'Tugas berhasil dibuat.',
            'task' => $task->load(['category', 'project', 'subtasks', 'tags', 'attachments']),
        ], 201);
    }

    public function show(Request $request, Task $task): JsonResponse
    {
        abort_if($task->user_id !== $request->user()->id, 403);

        return response()->json([
            'task' => $task->load(['category', 'project', 'subtasks', 'tags', 'attachments']),
        ]);
    }

    public function update(TaskRequest $request, Task $task): JsonResponse
    {
        abort_if($task->user_id !== $request->user()->id, 403);

        $data = $request->validated();
        $tagNames = $data['tags'] ?? null;
        unset($data['tags']);

        $previousStatus = $task->status;

        if (isset($data['status'])) {
            if ($data['status'] === 'completed' && $previousStatus !== 'completed') {
                $data['completed_at'] = now();
            } elseif ($data['status'] !== 'completed' && $previousStatus === 'completed') {
                $data['completed_at'] = null;
            }
        }

        DB::transaction(function () use ($task, $data, $tagNames, $previousStatus, $request): void {
            $task->update($data);

            if ($tagNames !== null) {
                $this->syncTags($task, $request->user()->id, $tagNames);
            }

            $action = 'task_updated';
            $summary = "Memperbarui tugas: {$task->title}";
            if ($previousStatus !== 'completed' && $task->status === 'completed') {
                $action = 'task_completed';
                $summary = "Menyelesaikan tugas: {$task->title}";
            } elseif ($previousStatus === 'completed' && $task->status !== 'completed') {
                $action = 'task_reopened';
                $summary = "Membuka kembali tugas: {$task->title}";
            }

            ActivityLogService::record($request->user()->id, $action, 'task', $task->id, $summary);
        });

        return response()->json([
            'message' => 'Tugas berhasil diperbarui.',
            'task' => $task->fresh()->load(['category', 'project', 'subtasks', 'tags', 'attachments']),
        ]);
    }

    public function complete(Request $request, Task $task): JsonResponse
    {
        abort_if($task->user_id !== $request->user()->id, 403);

        $task->update([
            'status' => 'completed',
            'completed_at' => now(),
        ]);

        $task->reminders()
            ->where('status', 'pending')
            ->update(['status' => 'cancelled', 'is_active' => false]);

        ActivityLogService::record(
            $request->user()->id,
            'task_completed',
            'task',
            $task->id,
            "Menyelesaikan tugas: {$task->title}"
        );

        return response()->json([
            'message' => 'Tugas ditandai selesai.',
            'task' => $task->fresh()->load(['category', 'project', 'subtasks', 'tags']),
        ]);
    }

    public function reopen(Request $request, Task $task): JsonResponse
    {
        abort_if($task->user_id !== $request->user()->id, 403);

        $task->update([
            'status' => 'in_progress',
            'completed_at' => null,
        ]);

        ActivityLogService::record(
            $request->user()->id,
            'task_reopened',
            'task',
            $task->id,
            "Membuka kembali tugas: {$task->title}"
        );

        return response()->json([
            'message' => 'Tugas dibuka kembali.',
            'task' => $task->fresh()->load(['category', 'project', 'subtasks', 'tags']),
        ]);
    }

    public function duplicate(Request $request, Task $task): JsonResponse
    {
        abort_if($task->user_id !== $request->user()->id, 403);

        $copy = DB::transaction(function () use ($task, $request): Task {
            $clone = $task->replicate(['completed_at', 'archived_at']);
            $clone->title = "{$task->title} (Salinan)";
            $clone->status = 'not_started';
            $clone->completed_at = null;
            $clone->archived_at = null;
            $clone->save();

            foreach ($task->subtasks as $subtask) {
                $clone->subtasks()->create([
                    'title' => $subtask->title,
                    'is_completed' => false,
                    'sort_order' => $subtask->sort_order,
                ]);
            }

            $clone->tags()->sync($task->tags->pluck('id')->all());

            ActivityLogService::record(
                $request->user()->id,
                'task_created',
                'task',
                $clone->id,
                "Menduplikasi tugas: {$clone->title}"
            );

            return $clone;
        });

        return response()->json([
            'message' => 'Tugas berhasil diduplikasi.',
            'task' => $copy->load(['category', 'project', 'subtasks', 'tags']),
        ], 201);
    }

    public function archive(Request $request, Task $task): JsonResponse
    {
        abort_if($task->user_id !== $request->user()->id, 403);

        $task->update(['archived_at' => now()]);

        return response()->json([
            'message' => 'Tugas berhasil diarsipkan.',
            'task' => $task->fresh(),
        ]);
    }

    public function destroy(Request $request, Task $task): JsonResponse
    {
        abort_if($task->user_id !== $request->user()->id, 403);

        $task->delete();

        return response()->json([
            'message' => 'Tugas berhasil dihapus.',
        ]);
    }

    private function syncTags(Task $task, int $userId, array $tagNames): void
    {
        $tagIds = collect($tagNames)
            ->map(fn (string $name) => trim($name))
            ->filter()
            ->unique()
            ->map(function (string $name) use ($userId): int {
                $tag = Tag::firstOrCreate(
                    ['user_id' => $userId, 'name' => $name],
                    ['color' => '#7C3AED']
                );

                return $tag->id;
            })
            ->all();

        $task->tags()->sync($tagIds);
    }
}
