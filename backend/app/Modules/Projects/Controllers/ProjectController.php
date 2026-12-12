<?php

namespace App\Modules\Projects\Controllers;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Modules\ActivityLogs\Services\ActivityLogService;
use App\Modules\Projects\Requests\ProjectRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProjectController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Project::query()
            ->where('user_id', $request->user()->id)
            ->active()
            ->with(['category:id,name,color,icon'])
            ->withCount([
                'tasks as active_tasks_count' => fn ($q) => $q->whereNull('archived_at'),
                'tasks as completed_tasks_count' => fn ($q) => $q->whereNull('archived_at')->where('status', 'completed'),
                'milestones',
                'milestones as completed_milestones_count' => fn ($q) => $q->where('status', 'completed'),
            ]);

        if ($request->filled('status')) {
            $query->where('status', $request->string('status')->toString());
        }

        if ($request->filled('category_id')) {
            $query->where('category_id', $request->integer('category_id'));
        }

        if ($request->filled('priority')) {
            $query->where('priority', $request->string('priority')->toString());
        }

        if ($request->filled('search')) {
            $term = '%'.$request->string('search')->trim()->toString().'%';
            $query->where(function ($q) use ($term): void {
                $q->where('name', 'like', $term)
                    ->orWhere('description', 'like', $term);
            });
        }

        return response()->json([
            'projects' => $query->orderByDesc('updated_at')->get(),
        ]);
    }

    public function store(ProjectRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['user_id'] = $request->user()->id;
        $data['status'] = $data['status'] ?? 'active';
        $data['priority'] = $data['priority'] ?? 'medium';
        $data['color'] = $data['color'] ?? '#6D28D9';
        $data['icon'] = $data['icon'] ?? 'folder-kanban';

        $project = Project::create($data);

        ActivityLogService::record(
            $request->user()->id,
            'project_created',
            'project',
            $project->id,
            "Membuat proyek: {$project->name}"
        );

        return response()->json([
            'message' => 'Proyek berhasil dibuat.',
            'project' => $project->load(['category', 'milestones']),
        ], 201);
    }

    public function show(Request $request, Project $project): JsonResponse
    {
        abort_if($project->user_id !== $request->user()->id, 403);

        $project->load([
            'category:id,name,color,icon',
            'tasks' => fn ($q) => $q->whereNull('archived_at')
                ->with(['category:id,name,color', 'subtasks'])
                ->orderByRaw("CASE WHEN status = 'completed' THEN 1 ELSE 0 END")
                ->orderBy('due_date'),
            'milestones' => fn ($q) => $q->orderBy('target_date'),
            'attachments',
        ])->loadCount([
            'tasks as active_tasks_count' => fn ($q) => $q->whereNull('archived_at'),
            'tasks as completed_tasks_count' => fn ($q) => $q->whereNull('archived_at')->where('status', 'completed'),
        ]);

        return response()->json([
            'project' => $project,
        ]);
    }

    public function update(ProjectRequest $request, Project $project): JsonResponse
    {
        abort_if($project->user_id !== $request->user()->id, 403);

        $project->update($request->validated());

        ActivityLogService::record(
            $request->user()->id,
            'project_updated',
            'project',
            $project->id,
            "Memperbarui proyek: {$project->name}"
        );

        return response()->json([
            'message' => 'Proyek berhasil diperbarui.',
            'project' => $project->fresh()->load(['category', 'milestones']),
        ]);
    }

    public function archive(Request $request, Project $project): JsonResponse
    {
        abort_if($project->user_id !== $request->user()->id, 403);

        $project->update([
            'status' => 'archived',
            'archived_at' => now(),
        ]);

        ActivityLogService::record(
            $request->user()->id,
            'project_archived',
            'project',
            $project->id,
            "Mengarsipkan proyek: {$project->name}"
        );

        return response()->json([
            'message' => 'Proyek berhasil diarsipkan.',
            'project' => $project->fresh(),
        ]);
    }

    public function destroy(Request $request, Project $project): JsonResponse
    {
        abort_if($project->user_id !== $request->user()->id, 403);

        $project->delete();

        return response()->json([
            'message' => 'Proyek berhasil dihapus.',
        ]);
    }
}
