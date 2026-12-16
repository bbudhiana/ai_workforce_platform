<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tasks', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->foreignId('project_id')->constrained()->restrictOnDelete();
            $table->string('agent_id');
            $table->foreign('agent_id')->references('id')->on('agents')->restrictOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('title');
            $table->text('description');
            $table->string('status')->default('backlog');
            $table->string('priority')->default('medium');
            $table->string('source')->default('founder');
            $table->string('due');
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();

            $table->index(['status', 'agent_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tasks');
    }
};
