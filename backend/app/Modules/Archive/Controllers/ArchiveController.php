<?php

namespace App\Modules\Archive\Controllers;

use App\Http\Controllers\Controller;
use App\Models\Goal;
use App\Models\Idea;
use App\Models\Project;
use App\Models\Task;
use App\Modules\ActivityLogs\Services\ActivityLogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ArchiveController extends Controller
{
    private const ALLOWED_TYPES = ['task', 'project', 'idea', 'goal'];

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $type = $request->string('type', 'all')->toString();
        $search = trim($request->string('search')->toString());
        $like = "%{$search}%";

        $items = [];

        if (in_array($type, ['all', 'task'], true)) {
            $query = Task::query()
                ->where('user_id', $user->id)
                ->whereNotNull('archived_at');
            if ($search !== '') {
                $query->where(fn ($q) => $q->where('title', 'like', $like)->orWhere('description', 'like', $like));
            }
            foreach ($query->latest('archived_at')->get() as $task) {
                $items[] = [
                    'type' => 'task',
                    'id' => $task->id,
                    'title' => $task->title,
                    'description' => $task->description,
                    'status' => $task->status,
                    'archived_at' => $task->archived_at?->toIso8601String(),
                ];
            }
        }

        if (in_array($type, ['all', 'project'], true)) {
            $query = Project::query()
                ->where('user_id', $user->id)
                ->whereNotNull('archived_at');
            if ($search !== '') {
                $query->where(fn ($q) => $q->where('name', 'like', $like)->orWhere('description', 'like', $like));
            }
            foreach ($query->latest('archived_at')->get() as $project) {
                $items[] = [
                    'type' => 'project',
                    'id' => $project->id,
                    'title' => $project->name,
                    'description' => $project->description,
                    'status' => $project->status,
                    'archived_at' => $project->archived_at?->toIso8601String(),
                ];
            }
        }

        if (in_array($type, ['all', 'idea'], true)) {
            $query = Idea::query()
                ->where('user_id', $user->id)
                ->whereNotNull('archived_at');
            if ($search !== '') {
                $query->where(fn ($q) => $q->where('title', 'like', $like)->orWhere('description', 'like', $like));
            }
            foreach ($query->latest('archived_at')->get() as $idea) {
                $items[] = [
                    'type' => 'idea',
                    'id' => $idea->id,
                    'title' => $idea->title,
                    'description' => $idea->description,
                    'status' => $idea->status,
                    'archived_at' => $idea->archived_at?->toIso8601String(),
                ];
            }
        }

        if (in_array($type, ['all', 'goal'], true)) {
            $query = Goal::query()
                ->where('user_id', $user->id)
                ->whereNotNull('archived_at');
            if ($search !== '') {
                $query->where(fn ($q) => $q->where('title', 'like', $like)->orWhere('description', 'like', $like));
            }
            foreach ($query->latest('archived_at')->get() as $goal) {
                $items[] = [
                    'type' => 'goal',
                    'id' => $goal->id,
                    'title' => $goal->title,
                    'description' => $goal->description,
                    'status' => $goal->status,
                    'archived_at' => $goal->archived_at?->toIso8601String(),
                ];
            }
        }

        usort($items, fn (array $a, array $b) => strcmp((string) $b['archived_at'], (string) $a['archived_at']));

        return response()->json(['items' => $items]);
    }

    public function bulkArchive(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'entity_type' => ['required', Rule::in(self::ALLOWED_TYPES)],
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['integer'],
        ]);

        $now = now();
        $affected = match ($validated['entity_type']) {
            'task' => Task::where('user_id', $user->id)
                ->whereIn('id', $validated['ids'])
                ->update(['archived_at' => $now]),
            'project' => Project::where('user_id', $user->id)
                ->whereIn('id', $validated['ids'])
                ->update(['archived_at' => $now, 'status' => 'archived']),
            'idea' => Idea::where('user_id', $user->id)
                ->whereIn('id', $validated['ids'])
                ->update(['archived_at' => $now, 'status' => 'archived']),
            'goal' => Goal::where('user_id', $user->id)
                ->whereIn('id', $validated['ids'])
                ->update(['archived_at' => $now]),
        };

        ActivityLogService::record(
            $user->id,
            'bulk_archived',
            $validated['entity_type'],
            0,
            "Mengarsipkan {$affected} item {$validated['entity_type']} secara massal",
            ['ids' => $validated['ids']]
        );

        return response()->json([
            'message' => "{$affected} item berhasil diarsipkan.",
            'archived_count' => $affected,
        ]);
    }

    public function restore(Request $request, string $type, int $id): JsonResponse
    {
        $user = $request->user();
        $model = $this->findArchivedModel($user->id, $type, $id);

        if ($model instanceof Project && $model->status === 'archived') {
            $model->status = 'active';
        }
        if ($model instanceof Idea && $model->status === 'archived') {
            $model->status = 'inbox';
        }
        $model->archived_at = null;
        $model->save();

        $label = $model instanceof Project ? $model->name : $model->title;

        ActivityLogService::record(
            $user->id,
            'restored',
            $type,
            $model->id,
            "Memulihkan {$type} \"{$label}\" dari arsip"
        );

        return response()->json(['message' => 'Data berhasil dipulihkan dari arsip.']);
    }

    public function permanentDelete(Request $request, string $type, int $id): JsonResponse
    {
        $request->validate([
            'confirmation' => ['required', 'string', Rule::in(['HAPUS'])],
        ], [
            'confirmation.in' => 'Ketik HAPUS untuk mengonfirmasi penghapusan permanen.',
        ]);

        $user = $request->user();
        $model = $this->findArchivedModel($user->id, $type, $id);
        $label = $model instanceof Project ? $model->name : $model->title;
        $entityId = $model->id;

        $model->forceDelete();

        ActivityLogService::record(
            $user->id,
            'permanently_deleted',
            $type,
            $entityId,
            "Menghapus permanen {$type} \"{$label}\" dari arsip"
        );

        return response()->json(['message' => 'Data berhasil dihapus secara permanen.']);
    }

    private function findArchivedModel(int $userId, string $type, int $id): Task|Project|Idea|Goal
    {
        if (! in_array($type, self::ALLOWED_TYPES, true)) {
            abort(404, 'Tipe arsip tidak valid.');
        }

        return match ($type) {
            'task' => Task::where('user_id', $userId)->whereNotNull('archived_at')->findOrFail($id),
            'project' => Project::where('user_id', $userId)->whereNotNull('archived_at')->findOrFail($id),
            'idea' => Idea::where('user_id', $userId)->whereNotNull('archived_at')->findOrFail($id),
            'goal' => Goal::where('user_id', $userId)->whereNotNull('archived_at')->findOrFail($id),
        };
    }
}
