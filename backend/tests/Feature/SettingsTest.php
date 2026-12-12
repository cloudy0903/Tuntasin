<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SettingsTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_receives_default_settings_on_first_request(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->getJson('/api/settings')
            ->assertOk()
            ->assertJsonPath('settings.language', 'id')
            ->assertJsonPath('settings.timezone', 'Asia/Makassar')
            ->assertJsonPath('settings.date_format', 'DD/MM/YYYY')
            ->assertJsonPath('settings.time_format', '24h')
            ->assertJsonPath('settings.theme', 'light');
    }

    public function test_owner_can_update_settings_and_persist_changes(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->putJson('/api/settings', [
                'theme' => 'dark',
                'timezone' => 'Asia/Jakarta',
                'date_format' => 'YYYY-MM-DD',
                'time_format' => '12h',
                'notification_preferences' => [
                    'overdue_task' => false,
                ],
                'reminder_defaults' => [
                    'lead_minutes' => 60,
                ],
            ])
            ->assertOk()
            ->assertJsonPath('settings.theme', 'dark')
            ->assertJsonPath('settings.timezone', 'Asia/Jakarta')
            ->assertJsonPath('settings.date_format', 'YYYY-MM-DD')
            ->assertJsonPath('settings.time_format', '12h')
            ->assertJsonPath('settings.notification_preferences.overdue_task', false)
            ->assertJsonPath('settings.notification_preferences.in_app', true)
            ->assertJsonPath('settings.reminder_defaults.lead_minutes', 60);
    }

    public function test_invalid_timezone_is_rejected(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->putJson('/api/settings', [
                'timezone' => 'Mars/Olympus',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['timezone']);
    }
}
