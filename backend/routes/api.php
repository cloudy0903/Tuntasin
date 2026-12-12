<?php

use App\Modules\Archive\Controllers\ArchiveController;
use App\Modules\Authentication\Controllers\AuthController;
use App\Modules\Calendar\Controllers\CalendarController;
use App\Modules\Categories\Controllers\CategoryController;
use App\Modules\Dashboard\Controllers\DashboardController;
use App\Modules\Goals\Controllers\GoalController;
use App\Modules\Goals\Controllers\GoalMilestoneController;
use App\Modules\Ideas\Controllers\IdeaController;
use App\Modules\Notifications\Controllers\NotificationController;
use App\Modules\Projects\Controllers\ProjectController;
use App\Modules\Projects\Controllers\ProjectMilestoneController;
use App\Modules\Reminders\Controllers\ReminderController;
use App\Modules\Reports\Controllers\ReportController;
use App\Modules\Search\Controllers\GlobalSearchController;
use App\Modules\Settings\Controllers\SettingsController;
use App\Modules\Tasks\Controllers\AttachmentController;
use App\Modules\Tasks\Controllers\SubtaskController;
use App\Modules\Tasks\Controllers\TaskController;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

Route::get('/health', function (): JsonResponse {
    try {
        DB::connection()->getPdo();
        $dbStatus = 'connected';
    } catch (Throwable) {
        $dbStatus = 'disconnected';
    }

    return response()->json([
        'status' => $dbStatus === 'connected' ? 'ok' : 'degraded',
        'app' => config('app.name', 'Tuntasin'),
        'database' => $dbStatus,
        'timezone' => config('app.timezone', 'UTC'),
    ], $dbStatus === 'connected' ? 200 : 503);
});

Route::prefix('auth')->group(function (): void {
    Route::get('/session', [AuthController::class, 'session'])->name('auth.session');
    Route::post('/login', [AuthController::class, 'login'])->name('auth.login');
});

Route::middleware('auth:sanctum')->group(function (): void {
    Route::prefix('auth')->group(function (): void {
        Route::get('/me', [AuthController::class, 'me'])->name('auth.me');
        Route::post('/logout', [AuthController::class, 'logout'])->name('auth.logout');
        Route::put('/profile', [AuthController::class, 'updateProfile'])->name('auth.profile.update');
        Route::put('/password', [AuthController::class, 'changePassword'])->name('auth.password.update');
    });

    Route::get('/settings', [SettingsController::class, 'show'])->name('settings.show');
    Route::put('/settings', [SettingsController::class, 'update'])->name('settings.update');

    // Dashboard
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard.index');

    // Categories
    Route::get('/categories', [CategoryController::class, 'index']);
    Route::post('/categories', [CategoryController::class, 'store']);
    Route::put('/categories/{category}', [CategoryController::class, 'update']);
    Route::post('/categories/{category}/archive', [CategoryController::class, 'archive']);
    Route::post('/categories/{category}/restore', [CategoryController::class, 'restore']);
    Route::delete('/categories/{category}', [CategoryController::class, 'destroy']);

    // Tasks & Subtasks
    Route::get('/tasks', [TaskController::class, 'index']);
    Route::post('/tasks', [TaskController::class, 'store']);
    Route::get('/tasks/{task}', [TaskController::class, 'show']);
    Route::put('/tasks/{task}', [TaskController::class, 'update']);
    Route::post('/tasks/{task}/complete', [TaskController::class, 'complete']);
    Route::post('/tasks/{task}/reopen', [TaskController::class, 'reopen']);
    Route::post('/tasks/{task}/duplicate', [TaskController::class, 'duplicate']);
    Route::post('/tasks/{task}/archive', [TaskController::class, 'archive']);
    Route::delete('/tasks/{task}', [TaskController::class, 'destroy']);

    Route::post('/tasks/{task}/subtasks', [SubtaskController::class, 'store']);
    Route::put('/tasks/{task}/subtasks/{subtask}', [SubtaskController::class, 'update']);
    Route::delete('/tasks/{task}/subtasks/{subtask}', [SubtaskController::class, 'destroy']);

    // Projects & Milestones
    Route::get('/projects', [ProjectController::class, 'index']);
    Route::post('/projects', [ProjectController::class, 'store']);
    Route::get('/projects/{project}', [ProjectController::class, 'show']);
    Route::put('/projects/{project}', [ProjectController::class, 'update']);
    Route::post('/projects/{project}/archive', [ProjectController::class, 'archive']);
    Route::delete('/projects/{project}', [ProjectController::class, 'destroy']);

    Route::post('/projects/{project}/milestones', [ProjectMilestoneController::class, 'store']);
    Route::put('/projects/{project}/milestones/{milestone}', [ProjectMilestoneController::class, 'update']);
    Route::delete('/projects/{project}/milestones/{milestone}', [ProjectMilestoneController::class, 'destroy']);

    // Attachments
    Route::post('/attachments', [AttachmentController::class, 'store']);
    Route::get('/attachments/{attachment}/download', [AttachmentController::class, 'download']);
    Route::delete('/attachments/{attachment}', [AttachmentController::class, 'destroy']);

    // Calendar
    Route::get('/calendar/events', [CalendarController::class, 'events']);

    // Ideas & Notes (Phase 3 - FR-008)
    Route::get('/ideas', [IdeaController::class, 'index']);
    Route::post('/ideas', [IdeaController::class, 'store']);
    Route::get('/ideas/{idea}', [IdeaController::class, 'show']);
    Route::put('/ideas/{idea}', [IdeaController::class, 'update']);
    Route::post('/ideas/{idea}/archive', [IdeaController::class, 'archive']);
    Route::post('/ideas/{idea}/convert-to-task', [IdeaController::class, 'convertToTask']);
    Route::post('/ideas/{idea}/convert-to-project', [IdeaController::class, 'convertToProject']);
    Route::delete('/ideas/{idea}', [IdeaController::class, 'destroy']);

    // Goals & Milestones (Phase 3 - FR-009)
    Route::get('/goals', [GoalController::class, 'index']);
    Route::post('/goals', [GoalController::class, 'store']);
    Route::get('/goals/{goal}', [GoalController::class, 'show']);
    Route::put('/goals/{goal}', [GoalController::class, 'update']);
    Route::post('/goals/{goal}/archive', [GoalController::class, 'archive']);
    Route::delete('/goals/{goal}', [GoalController::class, 'destroy']);

    Route::post('/goals/{goal}/milestones', [GoalMilestoneController::class, 'store']);
    Route::put('/goals/{goal}/milestones/{milestone}', [GoalMilestoneController::class, 'update']);
    Route::delete('/goals/{goal}/milestones/{milestone}', [GoalMilestoneController::class, 'destroy']);

    // Reminders (Phase 3 - FR-010)
    Route::get('/reminders', [ReminderController::class, 'index']);
    Route::post('/reminders', [ReminderController::class, 'store']);
    Route::put('/reminders/{reminder}', [ReminderController::class, 'update']);
    Route::delete('/reminders/{reminder}', [ReminderController::class, 'destroy']);

    // Notification Center (Phase 3 - FR-011)
    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::get('/notifications/unread-count', [NotificationController::class, 'unreadCount']);
    Route::post('/notifications/read-all', [NotificationController::class, 'markAllAsRead']);
    Route::post('/notifications/{notification}/read', [NotificationController::class, 'markAsRead']);
    Route::delete('/notifications/{notification}', [NotificationController::class, 'destroy']);

    // Reports & Analytics (Phase 4 - FR-012)
    Route::get('/reports/overview', [ReportController::class, 'overview']);
    Route::get('/reports/export/pdf', [ReportController::class, 'exportPdf']);
    Route::get('/reports/export/excel', [ReportController::class, 'exportExcel']);

    // Global Search (Phase 4 - FR-014)
    Route::get('/search', [GlobalSearchController::class, 'index']);

    // Archive Management (Phase 4 - FR-013)
    Route::get('/archive', [ArchiveController::class, 'index']);
    Route::post('/archive/bulk', [ArchiveController::class, 'bulkArchive']);
    Route::post('/archive/{type}/{id}/restore', [ArchiveController::class, 'restore']);
    Route::delete('/archive/{type}/{id}/permanent', [ArchiveController::class, 'permanentDelete']);
});
