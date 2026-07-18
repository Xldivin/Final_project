<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\Role;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function signup(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8|confirmed',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $defaultRoleId = Role::where('is_default', true)->value('id')
            ?? Role::where('name', 'Supplier')->value('id');

        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'role_id' => $defaultRoleId,
        ]);

        return response()->json([
            'message' => 'User created successfully',
            'user' => $user
        ], 201);
    }

    public function login(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|string|email',
            'password' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        if (!Auth::attempt($request->only('email', 'password'))) {
            throw ValidationException::withMessages([
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        $user = Auth::user();
        $user->last_login_at = now();
        $user->save();

        $token = $user->createToken('auth_token')->plainTextToken;

        // Set HttpOnly Cookie
        $secure = app()->environment('production');
        $sameSite = $secure ? 'Strict' : 'Lax';

        $response = response()->json([
            'message' => 'Login successful',
            'user' => $user,
            'token' => $token,
        ]);

        $response->cookie(
            'auth_token',
            $token,
            60 * 24 * 7, // 7 days
            '/',
            null,
            $secure,
            true, // httpOnly
            false,
            $sameSite
        );

        return $response;
    }

    public function logout(Request $request)
    {
        \Log::debug('Logout request received');
        
        // Try to revoke the current token, but don't fail if it doesn't work
        try {
            $user = $request->user();
            \Log::debug('User authenticated:', ['user_id' => $user?->id]);
            
            if ($user) {
                $user->tokens()->delete();
                \Log::debug('Tokens deleted for user', ['user_id' => $user->id]);
            }
        } catch (\Throwable $e) {
            \Log::error('Token revocation failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
        }

        // Always clear the cookie and return success
        \Log::debug('Returning logout response');

        $secure = app()->environment('production');
        $sameSite = $secure ? 'Strict' : 'Lax';

        return response()
            ->json(['message' => 'Logged out successfully'])
            ->cookie('auth_token', null, -1, '/', null, $secure, true, false, $sameSite);
    }

    public function forgotPassword(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email|exists:users,email',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $token = Str::random(64);

        DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => $request->email],
            [
                'token' => Hash::make($token),
                'created_at' => now(),
            ]
        );

        return response()->json([
            'message' => 'Password reset instructions generated successfully.',
            'reset_token' => app()->environment('production') ? null : $token,
        ]);
    }

    public function resetPassword(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email|exists:users,email',
            'token' => 'required|string',
            'password' => 'required|string|min:8|confirmed',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $reset = DB::table('password_reset_tokens')->where('email', $request->email)->first();

        if (!$reset || !Hash::check($request->token, $reset->token) || now()->diffInMinutes($reset->created_at) > 60) {
            return response()->json([
                'message' => 'Invalid or expired reset token.',
            ], 422);
        }

        User::where('email', $request->email)->update([
            'password' => Hash::make($request->password),
        ]);

        DB::table('password_reset_tokens')->where('email', $request->email)->delete();

        return response()->json([
            'message' => 'Password reset successfully.',
        ]);
    }

    public function me(Request $request)
    {
        $user = $request->user();
        
        if (!$user) {
            return response()->json([
                'message' => 'Unauthenticated'
            ], 401);
        }

        return response()->json([
            'user' => $user->load('role')
        ]);
    }

    public function refresh(Request $request)
    {
        $user = $request->user();
        $user->tokens()->delete(); // Revoke all tokens
        $token = $user->createToken('auth_token')->plainTextToken;

        // Set HttpOnly Cookie
        $secure = app()->environment('production');
        $sameSite = $secure ? 'Strict' : 'Lax';

        $response = response()->json([
            'message' => 'Token refreshed',
            'token' => $token,
        ]);

        $response->cookie(
            'auth_token',
            $token,
            60 * 24 * 7, // 7 days
            '/',
            null,
            $secure,
            true, // httpOnly
            false,
            $sameSite
        );

        return $response;
    }
}
