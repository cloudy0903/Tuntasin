<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Goal;
use App\Models\Idea;
use App\Models\Project;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GlobalSearchTest extends TestCase
{
    use RefreshDatabase;

    public function test_global_search_finds_across_entities_and_filters_by_type(): void
    {
        $user = User::factory()->create();

        Task::create([
            'user_id' => $user->id,
            'title' => 'Siapkan Pitch Deck',
            'description' => 'Materi peluncuran alpha.',
            'status' => 'in_progress',
            'priority' => 'high',
        ]);

        Project::create([
            'user_id' => $user->id,
            'name' => 'Proyek Alpha Launch',
            'status' => 'active',
            'priority' => 'high',
        ]);

        Idea::create([
            'user_id' => $user->id,
            'title' => 'Ide Promo Alpha',
            'notes' => 'Strategi sosial media.',
            'status' => 'inbox',
        ]);

        Goal::create([
            'user_id' => $user->id,
            'title' => 'Sukses Alpha Release',
            'goal_type' => 'short_term',
            'status' => 'in_progress',
            'progress' => 30,
        ]);

        Category::create([
            'user_id' => $user->id,
            'name' => 'Alpha Ops',
            'color' => '#6D28D9',
            'icon' => 'tag',
        ]);

        // Unfiltered search for "Alpha" finds all 5 entities
        $this->actingAs($user)
            ->getJson('/api/search?q=Alpha')
            ->assertOk()
            ->assertJsonPath('total', 5);

        // Filtered by type=idea returns 1
        $this->actingAs($user)
            ->getJson('/api/search?q=Alpha&type=idea')
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('results.0.type', 'idea');
    }
}
