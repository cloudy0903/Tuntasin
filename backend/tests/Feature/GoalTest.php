<?php

namespace Tests\Feature;

use App\Models\Project;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GoalTest extends TestCase
{
    use RefreshDatabase;

    public function test_goal_with_milestones_and_linked_projects_tracks_progress(): void
    {
        $user = User::factory()->create();
        $project = Project::create([
            'user_id' => $user->id,
            'name' => 'Tuntasin v1.0',
            'status' => 'active',
            'priority' => 'high',
        ]);

        // Create goal linked to project
        $create = $this->actingAs($user)
            ->postJson('/api/goals', [
                'title' => 'Rilis Produk Pribadi Q4',
                'description' => 'Menyelesaikan MVP dan dokumentasi lengkap.',
                'goal_type' => 'short_term',
                'target_date' => now()->addMonths(2)->format('Y-m-d'),
                'project_ids' => [$project->id],
            ]);

        $create->assertCreated()
            ->assertJsonPath('goal.progress', 0)
            ->assertJsonCount(1, 'goal.projects');

        $goalId = $create->json('goal.id');

        // Add 2 milestones
        $m1 = $this->actingAs($user)
            ->postJson("/api/goals/{$goalId}/milestones", [
                'title' => 'Selesaikan Phase 3',
                'target_date' => now()->addWeeks(2)->format('Y-m-d'),
            ])
            ->assertCreated()
            ->json('milestone.id');

        $m2 = $this->actingAs($user)
            ->postJson("/api/goals/{$goalId}/milestones", [
                'title' => 'Audit Keamanan & Rilis',
                'target_date' => now()->addMonth()->format('Y-m-d'),
            ])
            ->assertCreated()
            ->json('milestone.id');

        // Complete 1 of 2 milestones -> progress 50%, status in_progress
        $this->actingAs($user)
            ->putJson("/api/goals/{$goalId}/milestones/{$m1}", ['is_completed' => true])
            ->assertOk()
            ->assertJsonPath('goal.progress', 50)
            ->assertJsonPath('goal.status', 'in_progress');

        // Complete second milestone -> progress 100%, status completed
        $this->actingAs($user)
            ->putJson("/api/goals/{$goalId}/milestones/{$m2}", ['is_completed' => true])
            ->assertOk()
            ->assertJsonPath('goal.progress', 100)
            ->assertJsonPath('goal.status', 'completed');

        // Archive goal
        $this->actingAs($user)
            ->postJson("/api/goals/{$goalId}/archive")
            ->assertOk();

        $this->actingAs($user)
            ->getJson('/api/goals')
            ->assertOk()
            ->assertJsonCount(0, 'goals');
    }
}
