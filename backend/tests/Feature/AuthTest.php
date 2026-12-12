<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        RateLimiter::clear('owner@tuntasin.local|127.0.0.1');
    }

    public function test_health_endpoint_returns_ok(): void
    {
        $response = $this->getJson('/api/health');

        $response->assertOk()
            ->assertJson([
                'status' => 'ok',
                'database' => 'connected',
            ]);
    }

    public function test_unauthenticated_user_cannot_access_private_endpoints(): void
    {
        $this->getJson('/api/auth/me')->assertUnauthorized();
        $this->getJson('/api/settings')->assertUnauthorized();
    }

    public function test_session_endpoint_returns_unauthenticated_state_without_401(): void
    {
        $this->getJson('/api/auth/session')
            ->assertOk()
            ->assertExactJson([
                'authenticated' => false,
                'user' => null,
                'settings' => null,
            ]);

        $user = User::factory()->create([
            'email' => 'owner@tuntasin.local',
            'password' => Hash::make('tuntasin123'),
        ]);

        $this->actingAs($user)
            ->getJson('/api/auth/session')
            ->assertOk()
            ->assertJsonPath('authenticated', true)
            ->assertJsonPath('user.email', 'owner@tuntasin.local')
            ->assertJsonPath('settings.timezone', 'Asia/Makassar');
    }

    public function test_owner_can_login_and_fetch_profile_with_default_settings(): void
    {
        $user = User::factory()->create([
            'name' => 'Pemilik Tuntasin',
            'email' => 'owner@tuntasin.local',
            'password' => Hash::make('tuntasin123'),
        ]);

        $response = $this->postJson('/api/auth/login', [
            'email' => 'owner@tuntasin.local',
            'password' => 'tuntasin123',
            'remember' => true,
        ]);

        $response->assertOk()
            ->assertJsonPath('user.id', $user->id)
            ->assertJsonPath('settings.timezone', 'Asia/Makassar')
            ->assertJsonPath('settings.language', 'id')
            ->assertJsonPath('settings.date_format', 'DD/MM/YYYY');

        $this->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.email', 'owner@tuntasin.local');
    }

    public function test_invalid_credentials_return_422_and_trigger_rate_limit(): void
    {
        User::factory()->create([
            'email' => 'owner@tuntasin.local',
            'password' => Hash::make('tuntasin123'),
        ]);

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/auth/login', [
                'email' => 'owner@tuntasin.local',
                'password' => 'salah-password',
            ])->assertStatus(422);
        }

        $this->postJson('/api/auth/login', [
            'email' => 'owner@tuntasin.local',
            'password' => 'salah-password',
        ])->assertStatus(429);
    }

    public function test_owner_can_update_profile_and_change_password(): void
    {
        $user = User::factory()->create([
            'name' => 'Nama Lama',
            'email' => 'owner@tuntasin.local',
            'password' => Hash::make('passwordLama123'),
        ]);

        $this->actingAs($user)
            ->putJson('/api/auth/profile', [
                'name' => 'Nama Baru',
                'email' => 'owner@tuntasin.local',
            ])
            ->assertOk()
            ->assertJsonPath('user.name', 'Nama Baru');

        $this->actingAs($user)
            ->putJson('/api/auth/password', [
                'current_password' => 'passwordLama123',
                'password' => 'passwordBaru123',
                'password_confirmation' => 'passwordBaru123',
            ])
            ->assertOk();

        $this->assertTrue(Hash::check('passwordBaru123', $user->fresh()->password));
    }

    public function test_owner_can_logout(): void
    {
        $user = User::factory()->create([
            'email' => 'owner@tuntasin.local',
            'password' => Hash::make('tuntasin123'),
        ]);

        $this->actingAs($user)
            ->postJson('/api/auth/logout')
            ->assertOk()
            ->assertJsonPath('message', 'Logout berhasil.');
    }

    public function test_public_registration_route_does_not_exist(): void
    {
        $this->postJson('/api/auth/register', [
            'name' => 'Stranger',
            'email' => 'stranger@example.com',
            'password' => 'secret123',
        ])->assertNotFound();
    }
}
