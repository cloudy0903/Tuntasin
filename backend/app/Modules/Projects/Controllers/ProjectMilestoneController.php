<?php

namespace App\Modules\Projects\Controllers;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\ProjectMilestone;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ProjectMilestoneController extends Controller
{
    public function store(Request $request, Project $project): JsonResponse
    {
        abort_if($project->user_id !== $request->user()->id, 403);

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'description' => ['nullable', 'string'],
            'target_date' => ['nullable', 'date'],
        ], [
            'title.required' => 'Judul milestone wajib diisi.',
        ]);

        $milestone = $project->milestones()->create([
            ...$validated,
            'status' => 'pending',
        ]);

        return response()->json([
            'message' => 'Milestone proyek berhasil ditambahkan.',
            'milestone' => $milestone,
        ], 201);
    }

    public function update(Request $request, Project $project, ProjectMilestone $milestone): JsonResponse
    {
        abort_if($project->user_id !== $request->user()->id || $milestone->project_id !== $project->id, 403);

        $validated = $request->validate([
            'title' => ['sometimes', 'string', 'max:160'],
            'description' => ['nullable', 'string'],
            'target_date' => ['nullable', 'date'],
            'status' => ['sometimes', Rule::in(ProjectMilestone::STATUSES)],
        ]);

        if (isset($validated['status'])) {
            $validated['completed_at'] = $validated['status'] === 'completed' ? now() : null;
        }

        $milestone->update($validated);

        return response()->json([
            'message' => 'Milestone proyek berhasil diperbarui.',
            'milestone' => $milestone->fresh(),
        ]);
    }

    public function destroy(Request $request, Project $project, ProjectMilestone $milestone): JsonResponse
    {
        abort_if($project->user_id !== $request->user()->id || $milestone->project_id !== $project->id, 403);

        $milestone->delete();

        return response()->json([
            'message' => 'Milestone proyek berhasil dihapus.',
        ]);
    }
}
