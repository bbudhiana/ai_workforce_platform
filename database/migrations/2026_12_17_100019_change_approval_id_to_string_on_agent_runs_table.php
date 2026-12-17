<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Approvals use string ids (a-2002, a-01m…), so agent_runs.approval_id
     * cannot be an integer. On MySQL the old column rejected every run receipt
     * and caused approved actions to retry (and repeat) their side effects.
     */
    public function up(): void
    {
        Schema::table('agent_runs', function (Blueprint $table) {
            $table->string('approval_id')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('agent_runs', function (Blueprint $table) {
            $table->unsignedBigInteger('approval_id')->nullable()->change();
        });
    }
};
