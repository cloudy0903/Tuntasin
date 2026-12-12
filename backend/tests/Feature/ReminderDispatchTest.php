<?php

namespace Tests\Feature;

use App\Models\AppNotification;
use App\Models\Reminder;
use App\Models\Task;
use App\Models\User;
use App\Modules\Reminders\Services\ReminderDispatchService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ReminderDispatchTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config()->set('queue.default', 'sync');
    }

    public function test_due_reminder_dispatches_once_and_prevents_duplicates(): void
    {
        $user = User::factory()->create();
        $task = Task::create([
            'user_id' => $user->id,
            'title' => 'Submit Laporan Bulanan',
            'status' => 'in_progress',
            'priority' => 'high',
        ]);

        // Create due reminder via API
        $create = $this->actingAs($user)->postJson('/api/reminders', [
            'entity_type' => 'task',
            'entity_id' => $task->id,
            'reminder_type' => 'deadline',
            'remind_at' => now()->subMinute()->toIso8601String(),
        ]);

        $create->assertCreated()->assertJsonPath('reminder.status', 'pending');
        $reminderId = $create->json('reminder.id');

        $service = app(ReminderDispatchService::class);

        // First run dispatches 1 reminder and creates 1 notification (sync queue in phpunit)
        $dispatchedFirst = $service->dispatchDueReminders();
        $this->assertSame(1, $dispatchedFirst);

        $this->assertDatabaseHas('reminders', [
            'id' => $reminderId,
            'status' => 'sent',
        ]);
        $this->assertSame(1, AppNotification::where('user_id', $user->id)->where('type', 'reminder')->count());

        // Second run must NOT dispatch or duplicate notification
        $dispatchedSecond = $service->dispatchDueReminders();
        $this->assertSame(0, $dispatchedSecond);
        $this->assertSame(1, AppNotification::where('user_id', $user->id)->where('type', 'reminder')->count());
    }

    public function test_reminder_on_completed_task_is_cancelled_without_notification(): void
    {
        $user = User::factory()->create();
        $task = Task::create([
            'user_id' => $user->id,
            'title' => 'Tugas Sudah Beres',
            'status' => 'completed',
            'completed_at' => now(),
            'priority' => 'medium',
        ]);

        $reminder = Reminder::create([
            'user_id' => $user->id,
            'remindable_type' => Task::class,
            'remindable_id' => $task->id,
            'reminder_type' => 'task',
            'remind_at' => now()->subMinutes(5),
            'status' => 'pending',
            'channel' => 'in_app',
            'is_active' => true,
        ]);

        app(ReminderDispatchService::class)->dispatchDueReminders();

        $this->assertDatabaseHas('reminders', [
            'id' => $reminder->id,
            'status' => 'cancelled',
            'is_active' => false,
        ]);
        $this->assertSame(0, AppNotification::where('user_id', $user->id)->count());
    }

    public function test_inactive_reminder_is_not_dispatched(): void
    {
        $user = User::factory()->create();
        $task = Task::create([
            'user_id' => $user->id,
            'title' => 'Tugas Nonaktif Reminder',
            'status' => 'not_started',
            'priority' => 'low',
        ]);

        Reminder::create([
            'user_id' => $user->id,
            'remindable_type' => Task::class,
            'remindable_id' => $task->id,
            'reminder_type' => 'task',
            'remind_at' => now()->subMinutes(2),
            'status' => 'pending',
            'channel' => 'in_app',
            'is_active' => false,
        ]);

        $dispatched = app(ReminderDispatchService::class)->dispatchDueReminders();
        $this->assertSame(0, $dispatched);
        $this->assertSame(0, AppNotification::where('user_id', $user->id)->count());
    }
}
