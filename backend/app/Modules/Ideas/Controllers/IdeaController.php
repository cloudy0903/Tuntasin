<?php

namespace App\Modules\Ideas\Controllers;

use App\Http\Controllers\Controller;
use App\Models\Idea;
use App\Models\Project;
use App\Models\Tag;
use App\Models\Task;
use App\Modules\ActivityLogs\Services\ActivityLogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class IdeaController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $includeArchived = $request->boolean('include_archived', false);

        $query = Idea::query()
            ->where('user_id', $user->id)
            ->with([
                'category:id,name,color,icon',
                'tags:id,name,color',
                'convertedTask:id,title,status',
                'convertedProject:id,name,status',
            ]);

        if (! $includeArchived) {
            $query->active();
        }

        if ($request->filled('status') && $request->string('status')->toString() !== 'all') {
            $query->where('status', $request->string('status')->toString());
        }

        if ($request->filled('category_id')) {
            $query->where('category_id', $request->integer('category_id'));
        }

        if ($request->filled('tag')) {
            $tagName = trim($request->string('tag')->toString());
            $query->whereHas('tags', fn ($q) => $q->where('name', $tagName));
        }

        if ($request->filled('search')) {
            $term = trim($request->string('search')->toString());
            $query->where(function ($q) use ($term): void {
                $q->where('title', 'like', "%{$term}%")
                    ->orWhere('description', 'like', "%{$term}%")
                    ->orWhere('notes', 'like', "%{$term}%")
                    ->orWhereHas('tags', fn ($tq) => $tq->where('name', 'like', "%{$term}%"));
            });
        }

        $ideas = $query->latest('updated_at')->get();

        return response()->json(['ideas' => $ideas]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'category_id' => [
                'nullable',
                Rule::exists('categories', 'id')->where('user_id', $user->id),
            ],
            'status' => ['sometimes', Rule::in(Idea::STATUSES)],
            'notes' => ['nullable', 'string'],
            'tags' => ['sometimes', 'array'],
            'tags.*' => ['string', 'max:50'],
        ]);

        $idea = DB::transaction(function () use ($user, $validated): Idea {
            $status = $validated['status'] ?? 'inbox';
            $idea = Idea::create([
                'user_id' => $user->id,
                'category_id' => $validated['category_id'] ?? null,
                'title' => trim($validated['title']),
                'description' => $validated['description'] ?? null,
                'status' => $status,
                'notes' => $validated['notes'] ?? null,
                'archived_at' => $status === 'archived' ? now() : null,
            ]);

            if (array_key_exists('tags', $validated)) {
                $this->syncTags($idea, $user->id, $validated['tags']);
            }

            return $idea;
        });

        ActivityLogService::record(
            $user->id,
            'created',
            'idea',
            $idea->id,
            "Menambahkan ide \"{$idea->title}\""
        );

        return response()->json([
            'message' => 'Ide berhasil disimpan.',
            'idea' => $idea->load([
                'category:id,name,color,icon',
                'tags:id,name,color',
                'convertedTask:id,title,status',
                'convertedProject:id,name,status',
            ]),
        ], 201);
    }

    public function show(Request $request, Idea $idea): JsonResponse
    {
        $this->authorizeOwner($request, $idea);

        return response()->json([
            'idea' => $idea->load([
                'category:id,name,color,icon',
                'tags:id,name,color',
                'convertedTask:id,title,status',
                'convertedProject:id,name,status',
            ]),
        ]);
    }

    public function update(Request $request, Idea $idea): JsonResponse
    {
        $this->authorizeOwner($request, $idea);
        $user = $request->user();

        $validated = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'category_id' => [
                'nullable',
                Rule::exists('categories', 'id')->where('user_id', $user->id),
            ],
            'status' => ['sometimes', Rule::in(Idea::STATUSES)],
            'notes' => ['nullable', 'string'],
            'tags' => ['sometimes', 'array'],
            'tags.*' => ['string', 'max:50'],
        ]);

        DB::transaction(function () use ($idea, $user, $validated): void {
            $payload = collect($validated)->except(['tags'])->toArray();
            if (isset($payload['title'])) {
                $payload['title'] = trim($payload['title']);
            }
            if (isset($payload['status'])) {
                $payload['archived_at'] = $payload['status'] === 'archived' ? now() : null;
            }

            $idea->update($payload);

            if (array_key_exists('tags', $validated)) {
                $this->syncTags($idea, $user->id, $validated['tags']);
            }
        });

        ActivityLogService::record(
            $user->id,
            'updated',
            'idea',
            $idea->id,
            "Memperbarui ide \"{$idea->title}\""
        );

        return response()->json([
            'message' => 'Ide berhasil diperbarui.',
            'idea' => $idea->fresh()->load([
                'category:id,name,color,icon',
                'tags:id,name,color',
                'convertedTask:id,title,status',
                'convertedProject:id,name,status',
            ]),
        ]);
    }

    public function archive(Request $request, Idea $idea): JsonResponse
    {
        $this->authorizeOwner($request, $idea);

        $idea->update([
            'status' => 'archived',
            'archived_at' => now(),
        ]);

        ActivityLogService::record(
            $request->user()->id,
            'archived',
            'idea',
            $idea->id,
            "Mengarsipkan ide \"{$idea->title}\""
        );

        return response()->json([
            'message' => 'Ide berhasil diarsipkan.',
            'idea' => $idea->fresh(),
        ]);
    }

    public function convertToTask(Request $request, Idea $idea): JsonResponse
    {
        $this->authorizeOwner($request, $idea);
        $user = $request->user();

        $validated = $request->validate([
            'title' => ['sometimes', 'string', 'max:255'],
            'priority' => ['sometimes', Rule::in(Task::PRIORITIES)],
            'project_id' => [
                'nullable',
                Rule::exists('projects', 'id')->where('user_id', $user->id),
            ],
            'due_date' => ['nullable', 'date'],
        ]);

        [$task, $updatedIdea] = DB::transaction(function () use ($idea, $user, $validated): array {
            $task = Task::create([
                'user_id' => $user->id,
                'category_id' => $idea->category_id,
                'project_id' => $validated['project_id'] ?? null,
                'title' => trim($validated['title'] ?? $idea->title),
                'description' => $idea->description,
                'priority' => $validated['priority'] ?? 'medium',
                'status' => 'not_started',
                'due_date' => $validated['due_date'] ?? null,
                'notes' => $idea->notes,
            ]);

            $tagIds = $idea->tags()->pluck('tags.id')->all();
            if (! empty($tagIds)) {
                $task->tags()->sync($tagIds);
            }

            $idea->update([
                'converted_task_id' => $task->id,
                'status' => in_array($idea->status, ['inbox', 'developing'], true) ? 'implemented' : $idea->status,
            ]);

            return [$task, $idea->fresh()];
        });

        ActivityLogService::record(
            $user->id,
            'converted',
            'idea',
            $idea->id,
            "Mengonversi ide \"{$idea->title}\" menjadi tugas \"{$task->title}\"",
            ['converted_task_id' => $task->id]
        );

        return response()->json([
            'message' => 'Ide berhasil dikonversi menjadi tugas tanpa menghapus catatan sumber.',
            'task' => $task->load(['category:id,name,color', 'project:id,name,color,status', 'tags:id,name,color']),
            'idea' => $updatedIdea->load([
                'category:id,name,color,icon',
                'tags:id,name,color',
                'convertedTask:id,title,status',
                'convertedProject:id,name,status',
            ]),
        ], 201);
    }

    public function convertToProject(Request $request, Idea $idea): JsonResponse
    {
        $this->authorizeOwner($request, $idea);
        $user = $request->user();

        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'priority' => ['sometimes', Rule::in(Project::PRIORITIES)],
            'status' => ['sometimes', Rule::in(['planning', 'active', 'on_hold'])],
            'target_completion_date' => ['nullable', 'date'],
        ]);

        [$project, $updatedIdea] = DB::transaction(function () use ($idea, $user, $validated): array {
            $project = Project::create([
                'user_id' => $user->id,
                'category_id' => $idea->category_id,
                'name' => trim($validated['name'] ?? $idea->title),
                'description' => $idea->description,
                'priority' => $validated['priority'] ?? 'medium',
                'status' => $validated['status'] ?? 'planning',
                'target_completion_date' => $validated['target_completion_date'] ?? null,
                'notes' => $idea->notes,
                'color' => $idea->category?->color ?? '#6D28D9',
                'icon' => 'folder-kanban',
            ]);

            $idea->update([
                'converted_project_id' => $project->id,
                'status' => in_array($idea->status, ['inbox', 'developing'], true) ? 'implemented' : $idea->status,
            ]);

            return [$project, $idea->fresh()];
        });

        ActivityLogService::record(
            $user->id,
            'converted',
            'idea',
            $idea->id,
            "Mengonversi ide \"{$idea->title}\" menjadi proyek \"{$project->name}\"",
            ['converted_project_id' => $project->id]
        );

        return response()->json([
            'message' => 'Ide berhasil dikonversi menjadi proyek tanpa menghapus catatan sumber.',
            'project' => $project->load('category:id,name,color,icon'),
            'idea' => $updatedIdea->load([
                'category:id,name,color,icon',
                'tags:id,name,color',
                'convertedTask:id,title,status',
                'convertedProject:id,name,status',
            ]),
        ], 201);
    }

    public function destroy(Request $request, Idea $idea): JsonResponse
    {
        $this->authorizeOwner($request, $idea);
        $title = $idea->title;
        $ideaId = $idea->id;

        $idea->delete();

        ActivityLogService::record(
            $request->user()->id,
            'deleted',
            'idea',
            $ideaId,
            "Menghapus ide \"{$title}\""
        );

        return response()->json(['message' => 'Ide berhasil dihapus.']);
    }

    /**
     * @param  array<int, string>  $tagNames
     */
    private function syncTags(Idea $idea, int $userId, array $tagNames): void
    {
        $ids = collect($tagNames)
            ->map(fn (string $name) => trim($name))
            ->filter()
            ->unique()
            ->map(fn (string $name) => Tag::firstOrCreate(
                ['user_id' => $userId, 'name' => $name],
                ['color' => '#6D28D9']
            )->id)
            ->values()
            ->all();

        $idea->tags()->sync($ids);
    }

    private function authorizeOwner(Request $request, Idea $idea): void
    {
        if ($idea->user_id !== $request->user()->id) {
            abort(403, 'Akses ditolak.');
        }
    }
}
