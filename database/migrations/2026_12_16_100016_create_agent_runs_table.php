<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('agent_runs', function (Blueprint $table) {
            $table->id();
            // tasks.id is a string (t-1001): keep the prototype ids.
            $table->string('task_id')->nullable();
            $table->foreign('task_id')->references('id')->on('tasks')->nullOnDelete();
            $table->string('agent_id');
            $table->foreign('agent_id')->references('id')->on('agents')->restrictOnDelete();
            // approvals.id is a string (a-2002, a-01m…).
            $table->string('approval_id')->nullable();
            $table->foreign('approval_id')->references('id')->on('approvals')->nullOnDelete();
            $table->string('status')->default('queued');
            $table->string('driver')->default('fake');
            $table->unsignedTinyInteger('attempts')->default(0);
            $table->text('input')->nullable();
            $table->longText('output')->nullable();
            $table->text('error')->nullable();
            $table->string('model')->nullable();
            $table->unsignedInteger('tokens_in')->nullable();
            $table->unsignedInteger('tokens_out')->nullable();
            $table->timestamp('started_at')->nullable();
            $table->timestamp('finished_at')->nullable();
            $table->timestamps();

            $table->index(['status', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('agent_runs');
    }
};
