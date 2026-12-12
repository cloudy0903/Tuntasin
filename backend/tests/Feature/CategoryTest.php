<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Task;
use App\Models\User;
use Database\Seeders\DefaultCategorySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CategoryTest extends TestCase
{
    use RefreshDatabase;

    public function test_default_category_seeder_creates_seven_categories(): void
    {
        User::factory()->create();
        $this->seed(DefaultCategorySeeder::class);

        $this->assertDatabaseCount('categories', 7);
        $this->assertDatabaseHas('categories', ['name' => 'Pengembangan Software']);
        $this->assertDatabaseHas('categories', ['name' => 'Other']);
    }

    public function test_owner_can_crud_category_and_name_must_be_unique(): void
    {
        $user = User::factory()->create();

        $create = $this->actingAs($user)
            ->postJson('/api/categories', [
                'name' => 'Riset Produk',
                'color' => '#7C3AED',
                'icon' => 'flask-conical',
            ]);

        $create->assertCreated()->assertJsonPath('category.name', 'Riset Produk');
        $categoryId = $create->json('category.id');

        // Duplicate name rejected
        $this->actingAs($user)
            ->postJson('/api/categories', [
                'name' => 'Riset Produk',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name']);

        // Update
        $this->actingAs($user)
            ->putJson("/api/categories/{$categoryId}", [
                'name' => 'Riset & Inovasi',
                'color' => '#2563EB',
            ])
            ->assertOk()
            ->assertJsonPath('category.name', 'Riset & Inovasi');
    }

    public function test_deleting_used_category_requires_reassignment_or_confirmation(): void
    {
        $user = User::factory()->create();
        $catA = Category::create(['user_id' => $user->id, 'name' => 'Kategori A', 'color' => '#6D28D9', 'icon' => 'folder']);
        $catB = Category::create(['user_id' => $user->id, 'name' => 'Other', 'color' => '#64748B', 'icon' => 'folder']);

        $task = Task::create([
            'user_id' => $user->id,
            'category_id' => $catA->id,
            'title' => 'Tugas Terikat',
            'priority' => 'medium',
            'status' => 'not_started',
        ]);

        // Blocked without reassignment
        $this->actingAs($user)
            ->deleteJson("/api/categories/{$catA->id}")
            ->assertStatus(422)
            ->assertJsonPath('requires_reassignment', true)
            ->assertJsonPath('tasks_count', 1);

        // Allowed with reassignment
        $this->actingAs($user)
            ->deleteJson("/api/categories/{$catA->id}", [
                'reassign_to_category_id' => $catB->id,
            ])
            ->assertOk();

        $this->assertEquals($catB->id, $task->fresh()->category_id);
        $this->assertDatabaseMissing('categories', ['id' => $catA->id]);
    }
}
