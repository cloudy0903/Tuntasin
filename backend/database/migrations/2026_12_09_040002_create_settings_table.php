<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('settings', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('language', 10)->default('id');
            $table->string('timezone', 64)->default('Asia/Makassar');
            $table->string('date_format', 20)->default('DD/MM/YYYY');
            $table->string('time_format', 10)->default('24h');
            $table->string('theme', 20)->default('light');
            $table->json('notification_preferences')->nullable();
            $table->json('reminder_defaults')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('settings');
    }
};
