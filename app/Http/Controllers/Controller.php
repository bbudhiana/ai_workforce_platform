<?php

namespace App\Http\Controllers;

use App\Support\WorkforceNotifier;
use Illuminate\Http\RedirectResponse;

abstract class Controller
{
    /**
     * Redirect back to the Operations Center and tell other open tabs to refresh.
     */
    protected function done(): RedirectResponse
    {
        WorkforceNotifier::changed();

        return redirect()->route('home');
    }
}
