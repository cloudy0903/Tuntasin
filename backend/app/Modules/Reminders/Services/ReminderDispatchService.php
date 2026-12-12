<?php

namespace App\Modules\Reminders\Services;

use App\Models\AppNotification;
use App\Models\Reminder;
use App\Models\Task;
use App\Modules\Reminders\Jobs\SendReminderNotificationJob;
use Illuminate\Support\Facades\DB;

class ReminderDispatchService
{
    /**
     * Atomically lock due pending reminders and dispatch them to the queue.
     * Guarantees duplicate prevention even if scheduler runs concurrently.
     */
    public function dispatchDueReminders(): int
    {
        $reminderIds = DB::transaction(function (): array {
            $ids = Reminder::query()
                ->due()
                ->orderBy('remind_at')
                ->limit(100)
                ->lockForUpdate()
                ->pluck('id')
                ->all();

            if (! empty($ids)) {
                Reminder::whereIn('id', $ids)->update(['status' => 'processing']);
            }

            return $ids;
        });

        foreach ($reminderIds as $id) {
            SendReminderNotificationJob::dispatch($id);
        }

        return count($reminderIds);
    }

    /**
     * Scan active tasks for upcoming deadlines (next 24h) and overdue tasks,
     * creating deduplicated in-app notifications.
     */
    public function scanTaskDeadlines(): int
    {
        $created = 0;
        $now = now();
        $next24h = now()->addHours(24);
        $todayKey = $now->format('Y-m-d');

        $upcomingTasks = Task::query()
            ->active()
            ->where('status', '!=', 'completed')
            ->whereNotNull('due_date')
            ->whereBetween('due_date', [$now, $next24h])
            ->get();

        foreach ($upcomingTasks as $task) {
            $dedupeKey = "upcoming_deadline:task:{$task->id}:{$task->due_date->format('Y-m-d-H')}";
            $notif = AppNotification::firstOrCreate(
                ['dedupe_key' => $dedupeKey],
                [
                    'user_id' => $task->user_id,
                    'type' => 'upcoming_deadline',
                    'title' => "Deadline Mendekat: {$task->title}",
                    'message' => "Tugas \"{$task->title}\" jatuh tempo dalam kurang dari 24 jam.",
                    'related_type' => 'task',
                    'related_id' => $task->id,
                ]
            );
            if ($notif->wasRecentlyCreated) {
                $created++;
            }
        }

        $overdueTasks = Task::query()
            ->overdue()
            ->get();

        foreach ($overdueTasks as $task) {
            $dedupeKey = "overdue_task:task:{$task->id}:{$todayKey}";
            $notif = AppNotification::firstOrCreate(
                ['dedupe_key' => $dedupeKey],
                [
                    'user_id' => $task->user_id,
                    'type' => 'overdue_task',
                    'title' => "Tugas Overdue: {$task->title}",
                    'message' => "Tugas \"{$task->title}\" telah melewati batas waktu dan belum selesai.",
                    'related_type' => 'task',
                    'related_id' => $task->id,
                ]
            );
            if ($notif->wasRecentlyCreated) {
                $created++;
            }
        }

        return $created;
    }
}
