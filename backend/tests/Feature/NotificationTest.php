<?php

namespace Tests\Feature;

use App\Models\AppNotification;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class NotificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_notification_center_list_filter_and_read_status_updates_unread_count(): void
    {
        $user = User::factory()->create();

        $n1 = AppNotification::create([
            'user_id' => $user->id,
            'type' => 'reminder',
            'title' => 'Pengingat Review',
            'message' => 'Waktunya review sprint.',
            'related_type' => 'task',
            'related_id' => 1,
        ]);

        AppNotification::create([
            'user_id' => $user->id,
            'type' => 'overdue_task',
            'title' => 'Tugas Overdue',
            'message' => 'Tugas X melewati batas waktu.',
            'related_type' => 'task',
            'related_id' => 2,
        ]);

        // Unread count should be 2
        $this->actingAs($user)
            ->getJson('/api/notifications/unread-count')
            ->assertOk()
            ->assertJsonPath('unread_count', 2);

        // Filter by type=reminder returns 1
        $this->actingAs($user)
            ->getJson('/api/notifications?type=reminder')
            ->assertOk()
            ->assertJsonCount(1, 'notifications')
            ->assertJsonPath('unread_count', 2);

        // Mark first as read -> unread count becomes 1
        $this->actingAs($user)
            ->postJson("/api/notifications/{$n1->id}/read")
            ->assertOk()
            ->assertJsonPath('unread_count', 1);

        // Mark all as read -> unread count becomes 0
        $this->actingAs($user)
            ->postJson('/api/notifications/read-all')
            ->assertOk()
            ->assertJsonPath('unread_count', 0);
    }
}
