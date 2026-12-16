<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('approvals', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->string('requested_by_agent_id');
            $table->foreign('requested_by_agent_id')->references('id')->on('agents')->restrictOnDelete();
            $table->string('title');
            $table->text('summary');
            $table->json('details');
            $table->string('category');
            $table->string('risk');
            $table->string('value')->nullable();
            $table->string('due');
            $table->string('created_label');
            $table->string('status')->default('pending');
            $table->string('decided_label')->nullable();
            $table->text('decision_note')->nullable();
            $table->foreignId('decided_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('decided_at')->nullable();
            $table->timestamps();

            $table->index('status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('approvals');
    }
};
