<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('workflows', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->string('name');
            $table->text('description');
            $table->string('trigger');
            $table->unsignedTinyInteger('nodes');
            $table->string('status')->default('active');
            $table->string('last_run_label');
            $table->unsignedInteger('runs_today')->default(0);
            $table->unsignedTinyInteger('success_rate')->default(0);
            $table->string('last_result')->default('idle');
            $table->string('n8n_workflow_id')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('workflows');
    }
};
