<?php

namespace Tests\Feature;

use App\Models\Project;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProjectTest extends TestCase
{
    use RefreshDatabase;

    public function test_project_progress_updates_when_tasks_complete_and_archive_preserves_tasks(): void
    {
        $user = User::factory()->create();

        // Create project without tasks -> progress 0%
        $create = $this->actingAs($user)
            ->postJson('/api/projects', [
                'name' => 'Peluncuran Tuntasin',
                'status' => 'active',
                'priority' => 'high',
            ]);

        $create->assertCreated()->assertJsonPath('project.progress', 0);
        $projectId = $create->json('project.id');

        // Add 2 tasks
        $t1 = Task::create([
            'user_id' => $user->id,
            'project_id' => $projectId,
            'title' => 'Task 1',
            'status' => 'completed',
            'completed_at' => now(),
            'priority' => 'medium',
        ]);
        Task::create([
            'user_id' => $user->id,
            'project_id' => $projectId,
            'title' => 'Task 2',
            'status' => 'in_progress',
            'priority' => 'medium',
        ]);

        // Progress should be 50%
        $this->actingAs($user)
            ->getJson("/api/projects/{$projectId}")
            ->assertOk()
            ->assertJsonPath('project.progress', 50);

        // Add milestone
        $ms = $this->actingAs($user)
            ->postJson("/api/projects/{$projectId}/milestones", [
                'title' => 'Beta Launch',
                'target_date' => now()->addDays(10)->format('Y-m-d'),
            ]);
        $ms->assertCreated();

        // Archive project -> hidden from active list, tasks preserved
        $this->actingAs($user)
            ->postJson("/api/projects/{$projectId}/archive")
            ->assertOk();

        $this->actingAs($user)
            ->getJson('/api/projects')
            ->assertOk()
            ->assertJsonCount(0, 'projects');

        $this->assertDatabaseHas('tasks', ['id' => $t1->id, 'project_id' => $projectId]);
    }
}
