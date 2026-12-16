<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('leads', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->string('company');
            $table->string('contact');
            $table->unsignedBigInteger('value_idr');
            $table->string('stage')->default('new');
            $table->string('source');
            $table->string('owner_agent_id');
            $table->foreign('owner_agent_id')->references('id')->on('agents')->restrictOnDelete();
            $table->string('next_step');
            $table->string('updated_label');
            $table->timestamps();

            $table->index('stage');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('leads');
    }
};
