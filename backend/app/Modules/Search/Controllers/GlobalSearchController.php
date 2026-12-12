<?php

namespace App\Modules\Search\Controllers;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Goal;
use App\Models\Idea;
use App\Models\Project;
use App\Models\Task;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GlobalSearchController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $term = trim($request->string('q')->toString());
        $type = $request->string('type', 'all')->toString();

        if ($term === '') {
            return response()->json([
                'query' => '',
                'total' => 0,
                'results' => [],
            ]);
        }

        $like = "%{$term}%";
        $results = [];

        if (in_array($type, ['all', 'task'], true)) {
            $tasks = Task::query()
                ->where('user_id', $user->id)
                ->active()
                ->where(function ($q) use ($like): void {
                    $q->where('title', 'like', $like)
                        ->orWhere('description', 'like', $like)
                        ->orWhere('notes', 'like', $like);
                })
                ->limit(10)
                ->get();

            foreach ($tasks as $task) {
                $results[] = [
                    'type' => 'task',
                    'id' => $task->id,
                    'title' => $task->title,
                    'subtitle' => $task->description ?: ($task->notes ?: "Status: {$task->status}"),
                    'status' => $task->status,
                    'route' => '/tasks',
                ];
            }
        }

        if (in_array($type, ['all', 'project'], true)) {
            $projects = Project::query()
                ->where('user_id', $user->id)
                ->active()
                ->where(function ($q) use ($like): void {
                    $q->where('name', 'like', $like)
                        ->orWhere('description', 'like', $like)
                        ->orWhere('notes', 'like', $like);
                })
                ->limit(10)
                ->get();

            foreach ($projects as $project) {
                $results[] = [
                    'type' => 'project',
                    'id' => $project->id,
                    'title' => $project->name,
                    'subtitle' => $project->description ?: ($project->notes ?: "Progres: {$project->progress}%"),
                    'status' => $project->status,
                    'route' => "/projects/{$project->id}",
                ];
            }
        }

        if (in_array($type, ['all', 'category'], true)) {
            $categories = Category::query()
                ->where('user_id', $user->id)
                ->whereNull('archived_at')
                ->where('name', 'like', $like)
                ->limit(8)
                ->get();

            foreach ($categories as $category) {
                $results[] = [
                    'type' => 'category',
                    'id' => $category->id,
                    'title' => $category->name,
                    'subtitle' => 'Kategori pekerjaan',
                    'status' => 'active',
                    'route' => '/categories',
                ];
            }
        }

        if (in_array($type, ['all', 'idea'], true)) {
            $ideas = Idea::query()
                ->where('user_id', $user->id)
                ->active()
                ->where(function ($q) use ($like): void {
                    $q->where('title', 'like', $like)
                        ->orWhere('description', 'like', $like)
                        ->orWhere('notes', 'like', $like);
                })
                ->limit(10)
                ->get();

            foreach ($ideas as $idea) {
                $results[] = [
                    'type' => 'idea',
                    'id' => $idea->id,
                    'title' => $idea->title,
                    'subtitle' => $idea->description ?: ($idea->notes ?: "Status: {$idea->status}"),
                    'status' => $idea->status,
                    'route' => '/ideas',
                ];
            }
        }

        if (in_array($type, ['all', 'goal'], true)) {
            $goals = Goal::query()
                ->where('user_id', $user->id)
                ->active()
                ->where(function ($q) use ($like): void {
                    $q->where('title', 'like', $like)
                        ->orWhere('description', 'like', $like)
                        ->orWhere('notes', 'like', $like);
                })
                ->limit(10)
                ->get();

            foreach ($goals as $goal) {
                $results[] = [
                    'type' => 'goal',
                    'id' => $goal->id,
                    'title' => $goal->title,
                    'subtitle' => $goal->description ?: ($goal->notes ?: "Progres: {$goal->progress}%"),
                    'status' => $goal->status,
                    'route' => '/goals',
                ];
            }
        }

        return response()->json([
            'query' => $term,
            'total' => count($results),
            'results' => $results,
        ]);
    }
}
