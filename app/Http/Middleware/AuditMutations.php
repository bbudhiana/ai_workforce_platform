<?php

namespace App\Http\Middleware;

use App\Models\AuditLog;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Every successful state change is recorded with actor, route, and IP.
 * Bodies are stored redacted: secrets never reach the audit table.
 */
class AuditMutations
{
    private const REDACTED = ['password', 'password_confirmation', 'token', 'api_key', 'secret', 'recovery_code'];

    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        if ($request->isMethod('GET') || $response->isServerError() || $response->isClientError()) {
            return $response;
        }

        if ($request->user() === null || $request->is('broadcasting/*')) {
            return $response;
        }

        try {
            $route = $request->route();

            AuditLog::create([
                'user_id' => $request->user()->id,
                'action' => $route?->getName() ?? $request->method().' '.$request->path(),
                'auditable_type' => $route ? $this->modelClass($route->getActionName()) : null,
                'auditable_id' => $route ? $this->modelId($request) : null,
                'before' => null,
                'after' => $this->redact($request->except(['_token', '_method'])),
                'ip' => $request->ip(),
                'user_agent' => mb_substr((string) $request->userAgent(), 0, 500),
            ]);
        } catch (\Throwable $exception) {
            report($exception);
        }

        return $response;
    }

    /**
     * First non-null option on a mutation is the record being changed, or null for creates.
     */
    private function modelId(Request $request): ?int
    {
        foreach ($request->route()?->parameters() ?? [] as $parameter) {
            if (is_object($parameter) && method_exists($parameter, 'getKey')) {
                // Only integer keys fit the audit column (agents use string ids).
                $key = $parameter->getKey();

                return is_numeric($key) ? (int) $key : null;
            }
        }

        return null;
    }

    private function modelClass(string $action): ?string
    {
        $controller = str($action)->before('@')->value();

        return str_starts_with($controller, 'App\\Http\\Controllers\\')
            ? 'App\\Models\\'.str($controller)->afterLast('\\')->before('Controller')->append('')->value()
            : null;
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    private function redact(array $payload): array
    {
        foreach ($payload as $key => $value) {
            if (in_array($key, self::REDACTED, true)) {
                $payload[$key] = '[redacted]';
            } elseif (is_array($value)) {
                $payload[$key] = $this->redact($value);
            }
        }

        return $payload;
    }
}
