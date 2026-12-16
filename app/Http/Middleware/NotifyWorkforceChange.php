<?php

namespace App\Http\Middleware;

use App\Support\WorkforceNotifier;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Any non-GET request that succeeds invalidates open tabs. One place, every module.
 */
class NotifyWorkforceChange
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        if (! $request->isMethod('GET') && ! $request->is('broadcasting/*') && ! $response->isServerError() && ! $response->isClientError() && ! $request->expectsJson()) {
            WorkforceNotifier::changed();
        }

        return $response;
    }
}
