<?php

namespace App\Modules\ActivityLogs\Services;

use App\Models\ActivityLog;

class ActivityLogService
{
    public static function record(
        int $userId,
        string $actionType,
        string $entityType,
        int $entityId,
        string $summary,
        array $metadata = []
    ): ActivityLog {
        return ActivityLog::create([
            'user_id' => $userId,
            'action_type' => $actionType,
            'entity_type' => $entityType,
            'entity_id' => $entityId,
            'summary' => $summary,
            'metadata' => empty($metadata) ? null : $metadata,
        ]);
    }
}
