<?php

use App\Http\Controllers\AgentController;
use App\Http\Controllers\AnalyticsController;
use App\Http\Controllers\ApprovalController;
use App\Http\Controllers\ContentController;
use App\Http\Controllers\DocumentController;
use App\Http\Controllers\LeadController;
use App\Http\Controllers\N8nCallbackController;
use App\Http\Controllers\SettingController;
use App\Http\Controllers\TaskController;
use App\Http\Controllers\WorkflowController;
use App\Http\Controllers\WorkforceController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified', 'throttle:120,1'])->group(function () {
    Route::get('/', [WorkforceController::class, 'index'])->name('home');
    Route::get('/dashboard', [WorkforceController::class, 'dashboard'])->name('dashboard');
    Route::post('/tasks', [TaskController::class, 'store'])->name('tasks.store');
    Route::patch('/tasks/{task}/status', [TaskController::class, 'updateStatus'])->name('tasks.status');
    Route::post('/tasks/{task}/ai', [TaskController::class, 'run'])->name('tasks.run');
    Route::post('/tasks/{task}/approval', [TaskController::class, 'requestApproval'])->name('tasks.approval');
    Route::patch('/approvals/{approval}', [ApprovalController::class, 'decide'])->name('approvals.decide');

    Route::patch('/agents/{agent}/status', [AgentController::class, 'toggle'])->name('agents.toggle');
    Route::post('/agents/{agent}/instructions', [AgentController::class, 'instruct'])->name('agents.instruct');

    Route::patch('/workflows/{workflow}/status', [WorkflowController::class, 'toggle'])->name('workflows.toggle');
    Route::post('/workflows/{workflow}/run', [WorkflowController::class, 'run'])->name('workflows.run');

    Route::post('/documents', [DocumentController::class, 'store'])->name('documents.store');
    Route::patch('/documents/{document}/bookmark', [DocumentController::class, 'toggleBookmark'])->name('documents.bookmark');

    Route::post('/leads', [LeadController::class, 'store'])->name('leads.store');
    Route::patch('/leads/{lead}/advance', [LeadController::class, 'advance'])->name('leads.advance');

    Route::post('/content', [ContentController::class, 'store'])->name('content.store');
    Route::patch('/content/{content}/status', [ContentController::class, 'updateStatus'])->name('content.status');

    // '/settings' itself is a redirect owned by routes/settings.php.
    Route::patch('/settings/workspace', [SettingController::class, 'update'])->name('settings.workspace');

    Route::get('/analytics/export', [AnalyticsController::class, 'export'])->name('analytics.export');
});

// n8n calls this without a session; the HMAC signature is the auth.
Route::post('/webhooks/n8n/callback', [N8nCallbackController::class, 'handle'])
    ->middleware('throttle:120,1')
    ->name('webhooks.n8n');

require __DIR__.'/settings.php';
