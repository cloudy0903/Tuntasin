<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Goal;
use App\Models\Project;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ReportTest extends TestCase
{
    use RefreshDatabase;

    public function test_reports_overview_applies_filters_and_exports_valid_pdf_and_excel(): void
    {
        $user = User::factory()->create();
        $cat = Category::create(['user_id' => $user->id, 'name' => 'Work', 'color' => '#6D28D9', 'icon' => 'briefcase']);
        $project = Project::create(['user_id' => $user->id, 'category_id' => $cat->id, 'name' => 'Release v1', 'status' => 'active', 'priority' => 'high']);

        Task::create([
            'user_id' => $user->id,
            'category_id' => $cat->id,
            'project_id' => $project->id,
            'title' => 'Completed High Task',
            'status' => 'completed',
            'completed_at' => now(),
            'priority' => 'high',
        ]);

        Task::create([
            'user_id' => $user->id,
            'category_id' => $cat->id,
            'project_id' => $project->id,
            'title' => 'Overdue Low Task',
            'status' => 'in_progress',
            'priority' => 'low',
            'due_date' => now()->subDay(),
        ]);

        Goal::create([
            'user_id' => $user->id,
            'title' => 'Target Q4',
            'goal_type' => 'short_term',
            'status' => 'completed',
            'progress' => 100,
        ]);

        // Unfiltered overview -> 2 tasks, 1 completed (50%), 1 overdue
        $this->actingAs($user)
            ->getJson('/api/reports/overview?period=daily')
            ->assertOk()
            ->assertJsonPath('summary.total_tasks', 2)
            ->assertJsonPath('summary.completed_tasks', 1)
            ->assertJsonPath('summary.completion_rate', 50)
            ->assertJsonPath('summary.overdue_tasks', 1)
            ->assertJsonPath('summary.completed_goals', 1);

        // Filtered by priority=high -> only 1 task, 100% completion
        $this->actingAs($user)
            ->getJson('/api/reports/overview?priority=high')
            ->assertOk()
            ->assertJsonPath('summary.total_tasks', 1)
            ->assertJsonPath('summary.completion_rate', 100);

        // Export PDF -> valid PDF header
        $pdfRes = $this->actingAs($user)->get('/api/reports/export/pdf');
        $pdfRes->assertOk();
        $this->assertStringContainsString('application/pdf', (string) $pdfRes->headers->get('content-type'));
        $this->assertStringStartsWith('%PDF', $pdfRes->getContent());

        // Export Excel -> valid XLSX (ZIP magic bytes PK)
        $xlsxRes = $this->actingAs($user)->get('/api/reports/export/excel');
        $xlsxRes->assertOk();
        $this->assertStringContainsString('spreadsheetml', (string) $xlsxRes->headers->get('content-type'));
        $fileContent = file_get_contents($xlsxRes->getFile()->getPathname());
        $this->assertIsString($fileContent);
        $this->assertStringStartsWith('PK', $fileContent);
    }
}
