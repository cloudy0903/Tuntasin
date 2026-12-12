<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class IdeaTest extends TestCase
{
    use RefreshDatabase;

    public function test_idea_crud_search_and_convert_to_task_and_project_preserves_source(): void
    {
        $user = User::factory()->create();

        // Create idea without deadline
        $create = $this->actingAs($user)
            ->postJson('/api/ideas', [
                'title' => 'Integrasi Voice Note ke Task',
                'description' => 'Catat ide cepat lewat suara lalu ubah menjadi tugas.',
                'status' => 'developing',
                'notes' => 'Bisa pakai Web Speech API.',
                'tags' => ['mobile', 'productivity'],
            ]);

        $create->assertCreated()
            ->assertJsonPath('idea.title', 'Integrasi Voice Note ke Task')
            ->assertJsonCount(2, 'idea.tags');

        $ideaId = $create->json('idea.id');

        // Search by tag & keyword
        $this->actingAs($user)
            ->getJson('/api/ideas?search=productivity')
            ->assertOk()
            ->assertJsonCount(1, 'ideas');

        // Convert to Task -> creates task, updates status to implemented, keeps source idea
        $toTask = $this->actingAs($user)
            ->postJson("/api/ideas/{$ideaId}/convert-to-task", [
                'priority' => 'high',
            ]);

        $toTask->assertCreated()
            ->assertJsonPath('task.title', 'Integrasi Voice Note ke Task')
            ->assertJsonPath('idea.status', 'implemented');

        $taskId = $toTask->json('task.id');
        $this->assertDatabaseHas('ideas', [
            'id' => $ideaId,
            'converted_task_id' => $taskId,
            'deleted_at' => null,
        ]);

        // Convert to Project -> creates project, keeps source idea
        $toProject = $this->actingAs($user)
            ->postJson("/api/ideas/{$ideaId}/convert-to-project", [
                'priority' => 'medium',
                'status' => 'planning',
            ]);

        $toProject->assertCreated()
            ->assertJsonPath('project.name', 'Integrasi Voice Note ke Task');

        $projectId = $toProject->json('project.id');
        $this->assertDatabaseHas('ideas', [
            'id' => $ideaId,
            'converted_project_id' => $projectId,
            'deleted_at' => null,
        ]);

        // Archive idea -> hidden from active list
        $this->actingAs($user)
            ->postJson("/api/ideas/{$ideaId}/archive")
            ->assertOk();

        $this->actingAs($user)
            ->getJson('/api/ideas')
            ->assertOk()
            ->assertJsonCount(0, 'ideas');
    }
}
