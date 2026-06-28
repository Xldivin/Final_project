<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\Role;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Validator as ValidationValidator;

class UserController extends Controller
{
    public function index(Request $request)
    {
        $query = User::with('role');

        if ($request->has('search')) {
            $search = $request->search;
            $query->where(function($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%");
            });
        }

        if ($request->has('role_id')) {
            $query->where('role_id', $request->role_id);
        }

        if ($request->has('is_active')) {
            $query->where('is_active', $request->is_active === 'true');
        }

        $users = $query->paginate($request->get('per_page', 15));

        return response()->json($users);
    }

    public function show($id)
    {
        $user = User::with('role')->findOrFail($id);
        return response()->json($user);
    }

    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8|confirmed',
            'role_id' => 'required|exists:roles,id',
            'supplier_id' => 'nullable|exists:suppliers,id',
            'department' => 'nullable|string|max:255',
            'phone' => 'nullable|string|max:20',
            'is_active' => 'boolean'
        ]);

        $validator->after(function (ValidationValidator $validator) use ($request) {
            $roleName = Role::find($request->role_id)?->name;

            if (strtolower($roleName ?? '') === 'supplier' && !$request->supplier_id) {
                $validator->errors()->add('supplier_id', 'Supplier users must be linked to a supplier company.');
            }
        });

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'role_id' => $request->role_id,
            'supplier_id' => $request->supplier_id,
            'department' => $request->department,
            'phone' => $request->phone,
            'is_active' => $request->boolean('is_active', true)
        ]);

        return response()->json([
            'message' => 'User created successfully',
            'user' => $user->load('role')
        ], 201);
    }

    public function update(Request $request, $id)
    {
        $user = User::findOrFail($id);

        $validator = Validator::make($request->all(), [
            'name' => 'sometimes|required|string|max:255',
            'email' => 'sometimes|required|string|email|max:255|unique:users,email,' . $id,
            'role_id' => 'sometimes|required|exists:roles,id',
            'supplier_id' => 'nullable|exists:suppliers,id',
            'department' => 'nullable|string|max:255',
            'phone' => 'nullable|string|max:20',
            'is_active' => 'boolean',
            'preferences' => 'nullable'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $user->update($request->all());

        return response()->json([
            'message' => 'User updated successfully',
            'user' => $user->load('role')
        ]);
    }

    public function destroy($id)
    {
        $user = User::findOrFail($id);
        $user->delete();

        return response()->json([
            'message' => 'User deleted successfully'
        ]);
    }

    public function roles()
    {
        $roles = Role::all();
        return response()->json($roles);
    }

    public function createRole(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255|unique:roles',
            'description' => 'nullable|string',
            'permissions' => 'required',
            'is_default' => 'boolean'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $role = Role::create($request->all());

        return response()->json([
            'message' => 'Role created successfully',
            'role' => $role
        ], 201);
    }

    public function updateRole(Request $request, $id)
    {
        $role = Role::findOrFail($id);

        $validator = Validator::make($request->all(), [
            'name' => 'sometimes|required|string|max:255|unique:roles,name,' . $id,
            'description' => 'nullable|string',
            'permissions' => 'sometimes|required',
            'is_default' => 'boolean'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $role->update($request->all());

        return response()->json([
            'message' => 'Role updated successfully',
            'role' => $role
        ]);
    }

    public function activity(Request $request)
    {
        $query = ActivityLog::with(['user']);

        if ($request->has('user_id')) {
            $query->where('user_id', $request->user_id);
        }

        if ($request->has('action')) {
            $query->where('action', 'like', "%{$request->action}%");
        }

        if ($request->has('date_from')) {
            $query->where('created_at', '>=', $request->date_from);
        }

        if ($request->has('date_to')) {
            $query->where('created_at', '<=', $request->date_to);
        }

        $activities = $query->orderBy('created_at', 'desc')
                           ->paginate($request->get('per_page', 25));

        return response()->json($activities);
    }

    public function securitySettings()
    {
        // Mock security settings - in real app, store in database
        $settings = [
            'password_policy' => [
                'min_length' => 8,
                'require_uppercase' => true,
                'require_numbers' => true,
                'require_symbols' => false
            ],
            'session_timeout' => 480, // minutes
            'max_login_attempts' => 5,
            'mfa_required' => false,
            'password_expiry_days' => 90
        ];

        return response()->json($settings);
    }

    public function updateSecuritySettings(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'password_policy' => 'sometimes|array',
            'session_timeout' => 'sometimes|integer|min:15|max:1440',
            'max_login_attempts' => 'sometimes|integer|min:3|max:10',
            'mfa_required' => 'sometimes|boolean',
            'password_expiry_days' => 'sometimes|integer|min:30|max:365'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        // In real app, save to database
        return response()->json([
            'message' => 'Security settings updated successfully',
            'settings' => $request->all()
        ]);
    }

    public function toggleMfa(Request $request, $id)
    {
        $user = User::findOrFail($id);

        $validator = Validator::make($request->all(), [
            'enabled' => 'required|boolean',
            'secret' => 'required_if:enabled,true|string|nullable'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $user->update([
            'mfa_enabled' => $request->enabled,
            'mfa_secret' => $request->enabled ? $request->secret : null
        ]);

        return response()->json([
            'message' => 'MFA settings updated successfully',
            'user' => $user
        ]);
    }

    public function changeRole(Request $request, $id)
    {
        $user = User::findOrFail($id);

        $validator = Validator::make($request->all(), [
            'role_id' => 'required|exists:roles,id'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $user->update(['role_id' => $request->role_id]);

        return response()->json([
            'message' => 'User role updated successfully',
            'user' => $user->load('role')
        ]);
    }
}
