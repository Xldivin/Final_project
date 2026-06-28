<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class ReadTokenFromCookie
{
    /**
     * Handle an incoming request.
     *
     * @param  \Illuminate\Http\Request  $request
     * @param  \Closure  $next
     * @return mixed
     */
    public function handle(Request $request, Closure $next)
    {
        // If there's an auth_token cookie, set it as Authorization header
        $token = $request->cookie('auth_token');
        
        if ($token) {
            \Log::debug('ReadTokenFromCookie: Found token in cookie, setting Authorization header', [
                'path' => $request->getPathInfo(),
                'token_length' => strlen($token)
            ]);
            $request->headers->set('Authorization', 'Bearer ' . $token);
        } else {
            \Log::debug('ReadTokenFromCookie: No token in cookie', [
                'path' => $request->getPathInfo()
            ]);
        }

        return $next($request);
    }
}
