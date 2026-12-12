<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('goals', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('title');
            $table->text('description')->nullable();
            $table->string('goal_type', 32)->default('short_term');
            $table->date('start_date')->nullable();
            $table->date('target_date')->nullable();
            $table->string('status', 32)->default('not_started');
            $table->unsignedTinyInteger('progress')->default(0);
            $table->longText('notes')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamp('archived_at')->nullable();
            $table->softDeletes();
            $table->timestamps();

            $table->index(['user_id', 'status', 'archived_at']);
            $table->index(['user_id', 'goal_type']);
        });

        Schema::create('goal_milestones', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('goal_id')->constrained()->cascadeOnDelete();
            $table->string('title');
            $table->date('target_date')->nullable();
            $table->boolean('is_completed')->default(false);
            $table->timestamp('completed_at')->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('goal_project', function (Blueprint $table): void {
            $table->foreignId('goal_id')->constrained()->cascadeOnDelete();
            $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->primary(['goal_id', 'project_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('goal_project');
        Schema::dropIfExists('goal_milestones');
        Schema::dropIfExists('goals');
    }
};
