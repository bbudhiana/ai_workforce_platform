<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('documents', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->string('title');
            $table->text('excerpt');
            $table->string('category');
            $table->string('author_agent_id');
            $table->foreign('author_agent_id')->references('id')->on('agents')->restrictOnDelete();
            $table->string('updated_label');
            $table->unsignedSmallInteger('read_minutes');
            $table->timestamps();

            $table->index('category');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('documents');
    }
};
