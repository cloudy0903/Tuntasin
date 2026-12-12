<?php

use App\Modules\Reminders\Services\ReminderDispatchService;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('reminders:dispatch', function (ReminderDispatchService $service): void {
    $count = $service->dispatchDueReminders();
    $this->info("Dispatched {$count} due reminder(s).");
})->purpose('Dispatch due pending reminders to the queue without duplicates');

Artisan::command('notifications:scan-deadlines', function (ReminderDispatchService $service): void {
    $count = $service->scanTaskDeadlines();
    $this->info("Created {$count} deadline/overdue notification(s).");
})->purpose('Scan upcoming deadlines and overdue tasks for in-app notifications');

Schedule::command('reminders:dispatch')->everyMinute()->withoutOverlapping();
Schedule::command('notifications:scan-deadlines')->hourly()->withoutOverlapping();
