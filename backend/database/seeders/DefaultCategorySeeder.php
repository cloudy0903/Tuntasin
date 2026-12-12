<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\User;
use Illuminate\Database\Seeder;

class DefaultCategorySeeder extends Seeder
{
    public const DEFAULT_CATEGORIES = [
        ['name' => 'Pengembangan Software', 'color' => '#6D28D9', 'icon' => 'code-2'],
        ['name' => 'Pekerjaan Profesional', 'color' => '#2563EB', 'icon' => 'briefcase'],
        ['name' => 'Akademik', 'color' => '#0891B2', 'icon' => 'graduation-cap'],
        ['name' => 'Social Media & Content', 'color' => '#DB2777', 'icon' => 'megaphone'],
        ['name' => 'Personal Development', 'color' => '#059669', 'icon' => 'sparkles'],
        ['name' => 'Business & Ideas', 'color' => '#D97706', 'icon' => 'lightbulb'],
        ['name' => 'Other', 'color' => '#64748B', 'icon' => 'folder'],
    ];

    public function run(): void
    {
        $owner = User::first();
        if (! $owner) {
            return;
        }

        foreach (self::DEFAULT_CATEGORIES as $item) {
            Category::firstOrCreate(
                [
                    'user_id' => $owner->id,
                    'name' => $item['name'],
                ],
                [
                    'color' => $item['color'],
                    'icon' => $item['icon'],
                ]
            );
        }
    }
}
