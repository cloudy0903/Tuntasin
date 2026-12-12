<?php

namespace App\Modules\Tasks\Controllers;

use App\Http\Controllers\Controller;
use App\Models\Subtask;
use App\Models\Task;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SubtaskController extends Controller
{
    public function store(Request $request, Task $task): JsonResponse
    {
        abort_if($task->user_id !== $request->user()->id, 403);

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:200'],
        ], [
            'title.required' => 'Judul subtask wajib diisi.',
        ]);

        $nextOrder = ($task->subtasks()->max('sort_order') ?? -1) + 1;

        $subtask = $task->subtasks()->create([
            'title' => trim($validated['title']),
            'is_completed' => false,
            'sort_order' => $nextOrder,
        ]);

        return response()->json([
            'message' => 'Subtask berhasil ditambahkan.',
            'subtask' => $subtask,
        ], 201);
    }

    public function update(Request $request, Task $task, Subtask $subtask): JsonResponse
    {
        abort_if($task->user_id !== $request->user()->id || $subtask->task_id !== $task->id, 403);

        $validated = $request->validate([
            'title' => ['sometimes', 'string', 'max:200'],
            'is_completed' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0'],
        ]);

        $subtask->update($validated);

        return response()->json([
            'message' => 'Subtask berhasil diperbarui.',
            'subtask' => $subtask->fresh(),
        ]);
    }

    public function destroy(Request $request, Task $task, Subtask $subtask): JsonResponse
    {
        abort_if($task->user_id !== $request->user()->id || $subtask->task_id !== $task->id, 403);

        $subtask->delete();

        return response()->json([
            'message' => 'Subtask berhasil dihapus.',
        ]);
    }
}
