<?php

namespace App\Modules\Goals\Controllers;

use App\Http\Controllers\Controller;
use App\Models\Goal;
use App\Models\GoalMilestone;
use App\Modules\ActivityLogs\Services\ActivityLogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GoalMilestoneController extends Controller
{
    public function store(Request $request, Goal $goal): JsonResponse
    {
        $this->authorizeOwner($request, $goal);

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'target_date' => ['nullable', 'date'],
        ]);

        $milestone = $goal->milestones()->create([
            'title' => trim($validated['title']),
            'target_date' => $validated['target_date'] ?? null,
            'is_completed' => false,
            'sort_order' => (int) $goal->milestones()->max('sort_order') + 1,
        ]);

        $goal->recalculateProgressFromMilestones();

        ActivityLogService::record(
            $request->user()->id,
            'created',
            'goal_milestone',
            $milestone->id,
            "Menambahkan milestone \"{$milestone->title}\" pada target \"{$goal->title}\""
        );

        return response()->json([
            'message' => 'Milestone berhasil ditambahkan.',
            'milestone' => $milestone,
            'goal' => $goal->fresh()->load(['milestones', 'projects:id,name,color,status']),
        ], 201);
    }

    public function update(Request $request, Goal $goal, GoalMilestone $milestone): JsonResponse
    {
        $this->authorizeOwner($request, $goal);
        if ($milestone->goal_id !== $goal->id) {
            abort(404);
        }

        $validated = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'target_date' => ['nullable', 'date'],
            'is_completed' => ['sometimes', 'boolean'],
        ]);

        if (isset($validated['title'])) {
            $validated['title'] = trim($validated['title']);
        }
        if (array_key_exists('is_completed', $validated)) {
            $validated['completed_at'] = $validated['is_completed'] ? now() : null;
        }

        $milestone->update($validated);
        $goal->recalculateProgressFromMilestones();

        return response()->json([
            'message' => 'Milestone berhasil diperbarui.',
            'milestone' => $milestone->fresh(),
            'goal' => $goal->fresh()->load(['milestones', 'projects:id,name,color,status']),
        ]);
    }

    public function destroy(Request $request, Goal $goal, GoalMilestone $milestone): JsonResponse
    {
        $this->authorizeOwner($request, $goal);
        if ($milestone->goal_id !== $goal->id) {
            abort(404);
        }

        $milestone->delete();
        $goal->recalculateProgressFromMilestones();

        return response()->json([
            'message' => 'Milestone berhasil dihapus.',
            'goal' => $goal->fresh()->load(['milestones', 'projects:id,name,color,status']),
        ]);
    }

    private function authorizeOwner(Request $request, Goal $goal): void
    {
        if ($goal->user_id !== $request->user()->id) {
            abort(403, 'Akses ditolak.');
        }
    }
}
