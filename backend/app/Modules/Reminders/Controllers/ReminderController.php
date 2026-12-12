<?php

namespace App\Modules\Reminders\Controllers;

use App\Http\Controllers\Controller;
use App\Models\GoalMilestone;
use App\Models\Project;
use App\Models\ProjectMilestone;
use App\Models\Reminder;
use App\Models\Task;
use App\Modules\ActivityLogs\Services\ActivityLogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;

class ReminderController extends Controller
{
    /**
     * @var array<string, class-string>
     */
    private const ENTITY_MAP = [
        'task' => Task::class,
        'project' => Project::class,
        'project_milestone' => ProjectMilestone::class,
        'goal_milestone' => GoalMilestone::class,
    ];

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = Reminder::query()
            ->where('user_id', $user->id)
            ->with('remindable');

        if ($request->filled('entity_type') && isset(self::ENTITY_MAP[$request->string('entity_type')->toString()])) {
            $query->where('remindable_type', self::ENTITY_MAP[$request->string('entity_type')->toString()]);
        }

        if ($request->filled('entity_id')) {
            $query->where('remindable_id', $request->integer('entity_id'));
        }

        if ($request->filled('status') && $request->string('status')->toString() !== 'all') {
            $query->where('status', $request->string('status')->toString());
        }

        $reminders = $query->orderBy('remind_at')->get()->map(function (Reminder $reminder): array {
            $arr = $reminder->toArray();
            $arr['entity_label'] = $this->entityLabel($reminder->remindable);

            return $arr;
        });

        return response()->json(['reminders' => $reminders]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'entity_type' => ['required', Rule::in(array_keys(self::ENTITY_MAP))],
            'entity_id' => ['required', 'integer'],
            'reminder_type' => ['sometimes', Rule::in(Reminder::TYPES)],
            'remind_at' => ['required', 'date'],
            'title' => ['nullable', 'string', 'max:255'],
            'message' => ['nullable', 'string', 'max:1000'],
            'channel' => ['sometimes', Rule::in(Reminder::CHANNELS)],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $entity = $this->findOwnedEntity($user->id, $validated['entity_type'], (int) $validated['entity_id']);
        $timezone = $user->getOrCreateSettings()->timezone ?? 'Asia/Makassar';
        $remindAtUtc = Carbon::parse($validated['remind_at'], $timezone)->utc();

        $reminder = Reminder::create([
            'user_id' => $user->id,
            'remindable_type' => self::ENTITY_MAP[$validated['entity_type']],
            'remindable_id' => $entity->id,
            'reminder_type' => $validated['reminder_type'] ?? $this->defaultReminderType($validated['entity_type']),
            'title' => isset($validated['title']) ? trim($validated['title']) : null,
            'message' => $validated['message'] ?? null,
            'remind_at' => $remindAtUtc,
            'status' => 'pending',
            'channel' => $validated['channel'] ?? 'in_app',
            'is_active' => $validated['is_active'] ?? true,
        ]);

        ActivityLogService::record(
            $user->id,
            'created',
            'reminder',
            $reminder->id,
            'Membuat pengingat untuk '.$this->entityLabel($entity)
        );

        return response()->json([
            'message' => 'Pengingat berhasil disimpan.',
            'reminder' => array_merge($reminder->toArray(), [
                'entity_label' => $this->entityLabel($entity),
            ]),
        ], 201);
    }

    public function update(Request $request, Reminder $reminder): JsonResponse
    {
        $this->authorizeOwner($request, $reminder);
        $user = $request->user();

        $validated = $request->validate([
            'remind_at' => ['sometimes', 'date'],
            'reminder_type' => ['sometimes', Rule::in(Reminder::TYPES)],
            'title' => ['nullable', 'string', 'max:255'],
            'message' => ['nullable', 'string', 'max:1000'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $payload = $validated;
        if (isset($validated['remind_at'])) {
            $timezone = $user->getOrCreateSettings()->timezone ?? 'Asia/Makassar';
            $payload['remind_at'] = Carbon::parse($validated['remind_at'], $timezone)->utc();
            // Reset to pending if rescheduled to a new time
            if (in_array($reminder->status, ['sent', 'failed', 'cancelled'], true)) {
                $payload['status'] = 'pending';
                $payload['sent_at'] = null;
                $payload['last_error'] = null;
            }
        }

        if (array_key_exists('is_active', $validated) && $validated['is_active'] === false && $reminder->status === 'pending') {
            $payload['status'] = 'cancelled';
        } elseif (array_key_exists('is_active', $validated) && $validated['is_active'] === true && $reminder->status === 'cancelled') {
            $payload['status'] = 'pending';
        }

        $reminder->update($payload);

        return response()->json([
            'message' => 'Pengingat berhasil diperbarui.',
            'reminder' => $reminder->fresh(),
        ]);
    }

    public function destroy(Request $request, Reminder $reminder): JsonResponse
    {
        $this->authorizeOwner($request, $reminder);
        $reminder->delete();

        return response()->json(['message' => 'Pengingat berhasil dihapus.']);
    }

    private function findOwnedEntity(int $userId, string $entityType, int $entityId): mixed
    {
        return match ($entityType) {
            'task' => Task::where('user_id', $userId)->findOrFail($entityId),
            'project' => Project::where('user_id', $userId)->findOrFail($entityId),
            'project_milestone' => ProjectMilestone::whereHas('project', fn ($q) => $q->where('user_id', $userId))
                ->findOrFail($entityId),
            'goal_milestone' => GoalMilestone::whereHas('goal', fn ($q) => $q->where('user_id', $userId))
                ->findOrFail($entityId),
            default => abort(422, 'Tipe entitas pengingat tidak valid.'),
        };
    }

    private function defaultReminderType(string $entityType): string
    {
        return match ($entityType) {
            'project' => 'project',
            'project_milestone', 'goal_milestone' => 'milestone',
            default => 'task',
        };
    }

    private function entityLabel(mixed $entity): string
    {
        if ($entity instanceof Task || $entity instanceof ProjectMilestone || $entity instanceof GoalMilestone) {
            return $entity->title;
        }
        if ($entity instanceof Project) {
            return $entity->name;
        }

        return 'Entitas';
    }

    private function authorizeOwner(Request $request, Reminder $reminder): void
    {
        if ($reminder->user_id !== $request->user()->id) {
            abort(403, 'Akses ditolak.');
        }
    }
}
