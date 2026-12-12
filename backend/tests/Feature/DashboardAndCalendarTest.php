<?php

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\Project;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use LogicException;
use Tests\TestCase;

class DashboardAndCalendarTest extends TestCase
{
    use RefreshDatabase;

    public function test_dashboard_returns_live_stats_and_immutable_activity_logs(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->postJson('/api/tasks', [
            'title' => 'Kerjakan Proposal',
            'priority' => 'urgent',
            'due_date' => now()->addHours(2)->toIso8601String(),
        ])->assertCreated();

        $this->actingAs($user)->postJson('/api/projects', [
            'name' => 'Proyek Utama',
            'status' => 'active',
        ])->assertCreated();

        $dashboard = $this->actingAs($user)->getJson('/api/dashboard');
        $dashboard->assertOk()
            ->assertJsonPath('stats.active_tasks', 1)
            ->assertJsonPath('stats.active_projects', 1)
            ->assertJsonCount(2, 'recent_activities');

        // Activity log must be immutable
        $log = ActivityLog::first();
        $this->expectException(LogicException::class);
        $log->update(['summary' => 'Diubah']);
    }

    public function test_calendar_returns_dated_tasks_and_milestones_only(): void
    {
        $user = User::factory()->create();

        // Task WITH due_date
        Task::create([
            'user_id' => $user->id,
            'title' => 'Deadline Presentasi',
            'due_date' => now()->addDays(2),
            'priority' => 'high',
            'status' => 'in_progress',
        ]);

        // Task WITHOUT dates -> excluded from dated calendar events
        Task::create([
            'user_id' => $user->id,
            'title' => 'Tugas Tanpa Tanggal',
            'priority' => 'low',
            'status' => 'not_started',
        ]);

        $project = Project::create([
            'user_id' => $user->id,
            'name' => 'Proyek Kalender',
            'status' => 'active',
            'priority' => 'medium',
        ]);

        $project->milestones()->create([
            'title' => 'Milestone Rilis',
            'target_date' => now()->addDays(3)->format('Y-m-d'),
            'status' => 'pending',
        ]);

        $res = $this->actingAs($user)->getJson('/api/calendar/events');
        $res->assertOk()->assertJsonCount(2, 'events');
    }
}
