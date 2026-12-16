<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('settings', function (Blueprint $table) {
            $table->id();
            $table->string('workspace_name');
            $table->string('timezone');
            $table->boolean('require_approval')->default(true);
            $table->boolean('two_factor')->default(false);
            $table->boolean('audit_log')->default(true);
            $table->boolean('auto_run_low_risk')->default(false);
            $table->boolean('daily_digest')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('settings');
    }
};
