<?php

namespace App\Http\Controllers;

use App\Support\WorkforceState;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class WorkforceController extends Controller
{
    public function index(Request $request): Response
    {
        return Inertia::render('workforce', [
            'workforce' => WorkforceState::build($request->user()),
        ]);
    }

    /**
     * Starter-kit links still point at /dashboard; the platform's home is the
     * Operations Center.
     */
    public function dashboard(): RedirectResponse
    {
        return redirect()->route('home');
    }
}
