<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('reminders', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('remindable_type', 120);
            $table->unsignedBigInteger('remindable_id');
            $table->string('reminder_type', 32)->default('task');
            $table->string('title')->nullable();
            $table->text('message')->nullable();
            $table->timestamp('remind_at');
            $table->string('status', 32)->default('pending');
            $table->string('channel', 32)->default('in_app');
            $table->boolean('is_active')->default(true);
            $table->timestamp('sent_at')->nullable();
            $table->text('last_error')->nullable();
            $table->timestamps();

            $table->index(['remindable_type', 'remindable_id']);
            $table->index(['status', 'is_active', 'remind_at']);
            $table->index(['user_id', 'remind_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reminders');
    }
};
