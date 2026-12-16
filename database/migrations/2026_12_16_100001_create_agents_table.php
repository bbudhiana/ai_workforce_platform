<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('agents', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->string('name');
            $table->string('role');
            $table->string('department');
            $table->string('initials', 4);
            $table->string('accent', 9);
            $table->string('status')->default('active');
            $table->text('focus');
            $table->text('mandate');
            $table->unsignedInteger('monthly_done')->default(0);
            $table->unsignedInteger('monthly_target');
            $table->unsignedTinyInteger('success_rate')->default(0);
            $table->unsignedTinyInteger('autonomy')->default(0);
            $table->json('skills');
            $table->timestamps();

            $table->index('status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('agents');
    }
};
