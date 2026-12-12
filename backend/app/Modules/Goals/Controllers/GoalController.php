<?php

namespace App\Modules\Goals\Controllers;

use App\Http\Controllers\Controller;
use App\Models\Goal;
use App\Models\Project;
use App\Modules\ActivityLogs\Services\ActivityLogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class GoalController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $includeArchived = $request->boolean('include_archived', false);

        $query = Goal::query()
            ->where('user_id', $user->id)
            ->with([
                'milestones',
                'projects:id,name,color,status',
            ])
            ->withCount([
                'milestones',
                'milestones as completed_milestones_count' => fn ($q) => $q->where('is_completed', true),
            ]);

        if (! $includeArchived) {
            $query->active();
        }

        if ($request->filled('goal_type') && $request->string('goal_type')->toString() !== 'all') {
            $query->where('goal_type', $request->string('goal_type')->toString());
        }

        if ($request->filled('status') && $request->string('status')->toString() !== 'all') {
            $query->where('status', $request->string('status')->toString());
        }

        if ($request->filled('search')) {
            $term = trim($request->string('search')->toString());
            $query->where(function ($q) use ($term): void {
                $q->where('title', 'like', "%{$term}%")
                    ->orWhere('description', 'like', "%{$term}%")
                    ->orWhere('notes', 'like', "%{$term}%");
            });
        }

        $goals = $query->orderByRaw('target_date IS NULL, target_date ASC')->latest('id')->get();

        return response()->json(['goals' => $goals]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'goal_type' => ['sometimes', Rule::in(Goal::TYPES)],
            'start_date' => ['nullable', 'date'],
            'target_date' => ['nullable', 'date'],
            'status' => ['sometimes', Rule::in(Goal::STATUSES)],
            'progress' => ['sometimes', 'integer', 'min:0', 'max:100'],
            'notes' => ['nullable', 'string'],
            'project_ids' => ['sometimes', 'array'],
            'project_ids.*' => ['integer', Rule::exists('projects', 'id')->where('user_id', $user->id)],
        ]);

        $goal = DB::transaction(function () use ($user, $validated): Goal {
            $status = $validated['status'] ?? 'not_started';
            $progress = $validated['progress'] ?? ($status === 'completed' ? 100 : 0);

            $goal = Goal::create([
                'user_id' => $user->id,
                'title' => trim($validated['title']),
                'description' => $validated['description'] ?? null,
                'goal_type' => $validated['goal_type'] ?? 'short_term',
                'start_date' => $validated['start_date'] ?? null,
                'target_date' => $validated['target_date'] ?? null,
                'status' => $status,
                'progress' => $progress,
                'notes' => $validated['notes'] ?? null,
                'completed_at' => $status === 'completed' ? now() : null,
            ]);

            if (! empty($validated['project_ids'])) {
                $ownedIds = Project::where('user_id', $user->id)
                    ->whereIn('id', $validated['project_ids'])
                    ->pluck('id')
                    ->all();
                $goal->projects()->sync($ownedIds);
            }

            return $goal;
        });

        ActivityLogService::record(
            $user->id,
            'created',
            'goal',
            $goal->id,
            "Membuat target \"{$goal->title}\""
        );

        return response()->json([
            'message' => 'Target berhasil dibuat.',
            'goal' => $goal->load(['milestones', 'projects:id,name,color,status']),
        ], 201);
    }

    public function show(Request $request, Goal $goal): JsonResponse
    {
        $this->authorizeOwner($request, $goal);

        return response()->json([
            'goal' => $goal->load(['milestones', 'projects:id,name,color,status']),
        ]);
    }

    public function update(Request $request, Goal $goal): JsonResponse
    {
        $this->authorizeOwner($request, $goal);
        $user = $request->user();

        $validated = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'goal_type' => ['sometimes', Rule::in(Goal::TYPES)],
            'start_date' => ['nullable', 'date'],
            'target_date' => ['nullable', 'date'],
            'status' => ['sometimes', Rule::in(Goal::STATUSES)],
            'progress' => ['sometimes', 'integer', 'min:0', 'max:100'],
            'notes' => ['nullable', 'string'],
            'project_ids' => ['sometimes', 'array'],
            'project_ids.*' => ['integer', Rule::exists('projects', 'id')->where('user_id', $user->id)],
        ]);

        DB::transaction(function () use ($goal, $user, $validated): void {
            $payload = collect($validated)->except(['project_ids'])->toArray();
            if (isset($payload['title'])) {
                $payload['title'] = trim($payload['title']);
            }
            if (isset($payload['status'])) {
                if ($payload['status'] === 'completed') {
                    $payload['completed_at'] = $goal->completed_at ?? now();
                    $payload['progress'] = $payload['progress'] ?? 100;
                } else {
                    $payload['completed_at'] = null;
                }
            }

            $goal->update($payload);

            if (array_key_exists('project_ids', $validated)) {
                $ownedIds = Project::where('user_id', $user->id)
                    ->whereIn('id', $validated['project_ids'])
                    ->pluck('id')
                    ->all();
                $goal->projects()->sync($ownedIds);
            }
        });

        ActivityLogService::record(
            $user->id,
            'updated',
            'goal',
            $goal->id,
            "Memperbarui target \"{$goal->title}\""
        );

        return response()->json([
            'message' => 'Target berhasil diperbarui.',
            'goal' => $goal->fresh()->load(['milestones', 'projects:id,name,color,status']),
        ]);
    }

    public function archive(Request $request, Goal $goal): JsonResponse
    {
        $this->authorizeOwner($request, $goal);

        $goal->update(['archived_at' => now()]);

        ActivityLogService::record(
            $request->user()->id,
            'archived',
            'goal',
            $goal->id,
            "Mengarsipkan target \"{$goal->title}\""
        );

        return response()->json([
            'message' => 'Target berhasil diarsipkan.',
            'goal' => $goal->fresh(),
        ]);
    }

    public function destroy(Request $request, Goal $goal): JsonResponse
    {
        $this->authorizeOwner($request, $goal);
        $title = $goal->title;
        $goalId = $goal->id;

        $goal->delete();

        ActivityLogService::record(
            $request->user()->id,
            'deleted',
            'goal',
            $goalId,
            "Menghapus target \"{$title}\""
        );

        return response()->json(['message' => 'Target berhasil dihapus.']);
    }

    private function authorizeOwner(Request $request, Goal $goal): void
    {
        if ($goal->user_id !== $request->user()->id) {
            abort(403, 'Akses ditolak.');
        }
    }
}
