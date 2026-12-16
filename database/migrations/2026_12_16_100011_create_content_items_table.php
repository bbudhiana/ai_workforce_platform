<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('content_items', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->string('title');
            $table->string('channel');
            $table->unsignedTinyInteger('day');
            $table->string('status')->default('draft');
            $table->string('owner_agent_id');
            $table->foreign('owner_agent_id')->references('id')->on('agents')->restrictOnDelete();
            $table->string('format');
            $table->string('campaign');
            $table->text('excerpt');
            $table->timestamps();

            $table->index(['status', 'day']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('content_items');
    }
};
