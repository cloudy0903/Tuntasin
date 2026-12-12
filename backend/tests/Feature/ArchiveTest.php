<?php

namespace Tests\Feature;

use App\Models\Idea;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ArchiveTest extends TestCase
{
    use RefreshDatabase;

    public function test_bulk_archive_restore_and_confirmed_permanent_delete(): void
    {
        $user = User::factory()->create();

        $t1 = Task::create(['user_id' => $user->id, 'title' => 'Arsip Task 1', 'status' => 'completed', 'priority' => 'low']);
        $t2 = Task::create(['user_id' => $user->id, 'title' => 'Arsip Task 2', 'status' => 'completed', 'priority' => 'low']);
        $idea = Idea::create(['user_id' => $user->id, 'title' => 'Ide Lama', 'status' => 'archived', 'archived_at' => now()]);

        // Bulk archive tasks
        $this->actingAs($user)
            ->postJson('/api/archive/bulk', [
                'entity_type' => 'task',
                'ids' => [$t1->id, $t2->id],
            ])
            ->assertOk()
            ->assertJsonPath('archived_count', 2);

        // Archive index shows 3 archived items
        $this->actingAs($user)
            ->getJson('/api/archive')
            ->assertOk()
            ->assertJsonCount(3, 'items');

        // Restore t1 -> back to active tasks
        $this->actingAs($user)
            ->postJson("/api/archive/task/{$t1->id}/restore")
            ->assertOk();

        $this->assertDatabaseHas('tasks', ['id' => $t1->id, 'archived_at' => null]);

        // Permanent delete without confirmation -> 422
        $this->actingAs($user)
            ->deleteJson("/api/archive/idea/{$idea->id}/permanent", ['confirmation' => 'WRONG'])
            ->assertUnprocessable();

        // Permanent delete with confirmation='HAPUS' -> removed permanently
        $this->actingAs($user)
            ->deleteJson("/api/archive/idea/{$idea->id}/permanent", ['confirmation' => 'HAPUS'])
            ->assertOk();

        $this->assertDatabaseMissing('ideas', ['id' => $idea->id]);
    }
}
