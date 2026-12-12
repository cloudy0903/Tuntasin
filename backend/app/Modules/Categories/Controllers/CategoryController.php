<?php

namespace App\Modules\Categories\Controllers;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Modules\Categories\Requests\CategoryRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CategoryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Category::query()
            ->where('user_id', $request->user()->id)
            ->withCount([
                'tasks as total_tasks_count' => fn ($q) => $q->whereNull('archived_at'),
                'tasks as completed_tasks_count' => fn ($q) => $q->whereNull('archived_at')->where('status', 'completed'),
                'projects as active_projects_count' => fn ($q) => $q->whereNull('archived_at'),
            ])
            ->orderBy('name');

        if (! $request->boolean('include_archived', false)) {
            $query->active();
        }

        return response()->json([
            'categories' => $query->get(),
        ]);
    }

    public function store(CategoryRequest $request): JsonResponse
    {
        $category = Category::create([
            'user_id' => $request->user()->id,
            'name' => $request->string('name')->trim()->toString(),
            'color' => $request->string('color', '#6D28D9')->toString(),
            'icon' => $request->string('icon', 'folder')->toString(),
        ]);

        return response()->json([
            'message' => 'Kategori berhasil dibuat.',
            'category' => $category,
        ], 201);
    }

    public function update(CategoryRequest $request, Category $category): JsonResponse
    {
        abort_if($category->user_id !== $request->user()->id, 403);

        $category->update($request->validated());

        return response()->json([
            'message' => 'Kategori berhasil diperbarui.',
            'category' => $category->fresh(),
        ]);
    }

    public function archive(Request $request, Category $category): JsonResponse
    {
        abort_if($category->user_id !== $request->user()->id, 403);

        $category->update(['archived_at' => now()]);

        return response()->json([
            'message' => 'Kategori berhasil diarsipkan.',
            'category' => $category->fresh(),
        ]);
    }

    public function restore(Request $request, Category $category): JsonResponse
    {
        abort_if($category->user_id !== $request->user()->id, 403);

        $category->update(['archived_at' => null]);

        return response()->json([
            'message' => 'Kategori berhasil dipulihkan.',
            'category' => $category->fresh(),
        ]);
    }

    public function destroy(Request $request, Category $category): JsonResponse
    {
        abort_if($category->user_id !== $request->user()->id, 403);

        $tasksCount = $category->tasks()->withTrashed()->count();
        $projectsCount = $category->projects()->withTrashed()->count();
        $hasRelations = ($tasksCount + $projectsCount) > 0;

        $reassignId = $request->input('reassign_to_category_id');
        $forceUnlink = $request->boolean('force_unlink', false);

        if ($hasRelations && ! $reassignId && ! $forceUnlink) {
            return response()->json([
                'message' => 'Kategori masih digunakan oleh tugas atau proyek. Pindahkan ke kategori lain atau konfirmasi lepas relasi.',
                'requires_reassignment' => true,
                'tasks_count' => $tasksCount,
                'projects_count' => $projectsCount,
            ], 422);
        }

        if ($reassignId) {
            $target = Category::where('user_id', $request->user()->id)
                ->where('id', $reassignId)
                ->where('id', '!=', $category->id)
                ->first();

            if (! $target) {
                return response()->json([
                    'message' => 'Kategori tujuan pemindahan tidak valid.',
                ], 422);
            }
        }

        DB::transaction(function () use ($category, $reassignId): void {
            if ($reassignId) {
                $category->tasks()->withTrashed()->update(['category_id' => $reassignId]);
                $category->projects()->withTrashed()->update(['category_id' => $reassignId]);
            }
            $category->delete();
        });

        return response()->json([
            'message' => 'Kategori berhasil dihapus.',
        ]);
    }
}
