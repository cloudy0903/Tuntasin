<?php

namespace Database\Seeders;

use App\Models\Setting;
use App\Models\User;
use Illuminate\Database\Seeder;

class OwnerUserSeeder extends Seeder
{
    public function run(): void
    {
        $owner = User::firstOrCreate(
            ['email' => env('OWNER_EMAIL', 'owner@tuntasin.local')],
            [
                'name' => env('OWNER_NAME', 'Pemilik Tuntasin'),
                'password' => env('OWNER_DEFAULT_PASSWORD', 'tuntasin123'),
                'email_verified_at' => now(),
            ]
        );

        $owner->settings()->firstOrCreate(
            ['user_id' => $owner->id],
            Setting::defaultAttributes()
        );
    }
}
