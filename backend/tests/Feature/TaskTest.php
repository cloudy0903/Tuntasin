<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class TaskTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_can_create_complete_reopen_duplicate_and_detect_overdue(): void
    {
        $user = User::factory()->create();
        $category = Category::create([
            'user_id' => $user->id,
            'name' => 'Pengembangan Software',
            'color' => '#6D28D9',
            'icon' => 'code-2',
        ]);

        // Title required
        $this->actingAs($user)
            ->postJson('/api/tasks', ['description' => 'Tanpa judul'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['title']);

        // Create overdue task without project
        $create = $this->actingAs($user)
            ->postJson('/api/tasks', [
                'title' => 'Rilis API Tugas',
                'category_id' => $category->id,
                'priority' => 'urgent',
                'due_date' => now()->subDay()->toIso8601String(),
                'tags' => ['backend', 'mvp'],
            ]);

        $create->assertCreated()
            ->assertJsonPath('task.is_overdue', true)
            ->assertJsonCount(2, 'task.tags');

        $taskId = $create->json('task.id');

        // Appears in overdue view
        $this->actingAs($user)
            ->getJson('/api/tasks?view=overdue')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        // Complete task -> no longer overdue
        $this->actingAs($user)
            ->postJson("/api/tasks/{$taskId}/complete")
            ->assertOk()
            ->assertJsonPath('task.status', 'completed')
            ->assertJsonPath('task.is_overdue', false);

        // Reopen task -> overdue again
        $this->actingAs($user)
            ->postJson("/api/tasks/{$taskId}/reopen")
            ->assertOk()
            ->assertJsonPath('task.status', 'in_progress')
            ->assertJsonPath('task.is_overdue', true);

        // Duplicate task
        $this->actingAs($user)
            ->postJson("/api/tasks/{$taskId}/duplicate")
            ->assertCreated()
            ->assertJsonPath('task.title', 'Rilis API Tugas (Salinan)');
    }

    public function test_subtasks_and_attachments_work_for_task(): void
    {
        Storage::fake('local');
        $user = User::factory()->create();
        $task = Task::create([
            'user_id' => $user->id,
            'title' => 'Implementasi Subtask',
            'priority' => 'high',
            'status' => 'in_progress',
        ]);

        // Add subtask
        $sub = $this->actingAs($user)
            ->postJson("/api/tasks/{$task->id}/subtasks", ['title' => 'Buat migration'])
            ->assertCreated();

        $subId = $sub->json('subtask.id');

        // Toggle subtask complete (parent task status stays in_progress)
        $this->actingAs($user)
            ->putJson("/api/tasks/{$task->id}/subtasks/{$subId}", ['is_completed' => true])
            ->assertOk()
            ->assertJsonPath('subtask.is_completed', true);

        $this->assertEquals('in_progress', $task->fresh()->status);

        // Upload valid attachment
        $file = UploadedFile::fake()->create('spec.pdf', 120, 'application/pdf');
        $upload = $this->actingAs($user)
            ->postJson('/api/attachments', [
                'attachable_type' => 'task',
                'attachable_id' => $task->id,
                'file' => $file,
            ]);

        $upload->assertCreated()->assertJsonPath('attachment.file_name', 'spec.pdf');
        $attachmentId = $upload->json('attachment.id');

        // Delete attachment
        $this->actingAs($user)
            ->deleteJson("/api/attachments/{$attachmentId}")
            ->assertOk();
    }
}
