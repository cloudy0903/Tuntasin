<?php

namespace App\Modules\Reminders\Jobs;

use App\Models\AppNotification;
use App\Models\GoalMilestone;
use App\Models\Project;
use App\Models\ProjectMilestone;
use App\Models\Reminder;
use App\Models\Task;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\DB;
use Throwable;

class SendReminderNotificationJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    /**
     * @var array<int, int>
     */
    public array $backoff = [10, 60, 180];

    public function __construct(public readonly int $reminderId) {}

    public function handle(): void
    {
        DB::transaction(function (): void {
            $reminder = Reminder::query()
                ->whereKey($this->reminderId)
                ->lockForUpdate()
                ->first();

            if (! $reminder || ! $reminder->is_active || $reminder->status !== 'processing') {
                return;
            }

            $entity = $reminder->remindable;

            if ($this->shouldCancelForEntityState($entity)) {
                $reminder->update([
                    'status' => 'cancelled',
                    'is_active' => false,
                ]);

                return;
            }

            [$relatedType, $relatedId, $defaultTitle, $defaultMessage] = $this->resolveNotificationMeta($reminder, $entity);

            $dedupeKey = "reminder:{$reminder->id}:{$reminder->remind_at->timestamp}";

            AppNotification::firstOrCreate(
                ['dedupe_key' => $dedupeKey],
                [
                    'user_id' => $reminder->user_id,
                    'type' => 'reminder',
                    'title' => $reminder->title ?: $defaultTitle,
                    'message' => $reminder->message ?: $defaultMessage,
                    'related_type' => $relatedType,
                    'related_id' => $relatedId,
                ]
            );

            $reminder->update([
                'status' => 'sent',
                'sent_at' => now(),
                'last_error' => null,
            ]);
        });
    }

    public function failed(Throwable $exception): void
    {
        Reminder::whereKey($this->reminderId)->update([
            'status' => 'failed',
            'last_error' => mb_substr($exception->getMessage(), 0, 1000),
        ]);
    }

    private function shouldCancelForEntityState(mixed $entity): bool
    {
        if ($entity === null) {
            return true;
        }

        if ($entity instanceof Task) {
            return $entity->status === 'completed' || $entity->archived_at !== null;
        }

        if ($entity instanceof Project) {
            return in_array($entity->status, ['completed', 'archived'], true) || $entity->archived_at !== null;
        }

        if ($entity instanceof ProjectMilestone) {
            return $entity->status === 'completed';
        }

        if ($entity instanceof GoalMilestone) {
            return (bool) $entity->is_completed;
        }

        return false;
    }

    /**
     * @return array{0: string, 1: int, 2: string, 3: string}
     */
    private function resolveNotificationMeta(Reminder $reminder, mixed $entity): array
    {
        if ($entity instanceof Task) {
            return [
                'task',
                $entity->id,
                "Pengingat Tugas: {$entity->title}",
                "Waktunya menindaklanjuti tugas \"{$entity->title}\".",
            ];
        }

        if ($entity instanceof Project) {
            return [
                'project',
                $entity->id,
                "Pengingat Proyek: {$entity->name}",
                "Periksa perkembangan proyek \"{$entity->name}\".",
            ];
        }

        if ($entity instanceof ProjectMilestone) {
            return [
                'project',
                $entity->project_id,
                "Pengingat Milestone: {$entity->title}",
                "Milestone proyek \"{$entity->title}\" perlu perhatian Anda.",
            ];
        }

        if ($entity instanceof GoalMilestone) {
            return [
                'goal',
                $entity->goal_id,
                "Pengingat Milestone Target: {$entity->title}",
                "Milestone target \"{$entity->title}\" sudah memasuki jadwal pengingat.",
            ];
        }

        return [
            'reminder',
            $reminder->id,
            'Pengingat Tuntasin',
            'Anda memiliki pengingat terjadwal.',
        ];
    }
}
