<?php

namespace App\Http\Controllers;

use App\Models\Alert;
use App\Models\NotificationRule;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class AlertController extends Controller
{
    public function index(Request $request)
    {
        $query = Alert::query();

        if ($request->has('category') && $request->category !== 'all') {
            $query->where('category', $request->category);
        }

        if ($request->has('type')) {
            $query->where('type', $request->type);
        }

        if ($request->has('read') && $request->read !== 'all') {
            $query->where('read', $request->read === 'true');
        }

        $alerts = $query->orderBy('created_at', 'desc')
                        ->paginate($request->get('per_page', 15));

        return response()->json($alerts);
    }

    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'title' => 'required|string|max:255',
            'message' => 'required|string',
            'type' => 'required|in:critical,warning,info,success',
            'category' => 'required|string|max:255',
            'read' => 'boolean',
            'data' => 'nullable',
            'resolved_at' => 'nullable|date',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $alert = Alert::create($validator->validated());

        return response()->json([
            'message' => 'Alert created successfully',
            'alert' => $alert
        ], 201);
    }

    public function show($id)
    {
        $alert = Alert::findOrFail($id);
        return response()->json($alert);
    }

    public function markAsRead($id)
    {
        $alert = Alert::findOrFail($id);
        $alert->update(['read' => true]);

        return response()->json([
            'message' => 'Alert marked as read',
            'alert' => $alert
        ]);
    }

    public function unreadCount()
    {
        return response()->json([
            'count' => Alert::where('read', false)->count()
        ]);
    }

    public function byCategory($category)
    {
        return response()->json(
            Alert::where('category', $category)
                ->orderBy('created_at', 'desc')
                ->paginate(request()->get('per_page', 15))
        );
    }

    public function byType($type)
    {
        return response()->json(
            Alert::where('type', $type)
                ->orderBy('created_at', 'desc')
                ->paginate(request()->get('per_page', 15))
        );
    }

    public function update(Request $request, $id)
    {
        $alert = Alert::findOrFail($id);

        $validator = Validator::make($request->all(), [
            'title' => 'sometimes|required|string|max:255',
            'message' => 'sometimes|required|string',
            'type' => 'sometimes|required|in:critical,warning,info,success',
            'category' => 'sometimes|required|string|max:255',
            'read' => 'boolean',
            'data' => 'nullable',
            'resolved_at' => 'nullable|date',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $alert->update($validator->validated());

        return response()->json([
            'message' => 'Alert updated successfully',
            'alert' => $alert
        ]);
    }

    public function destroy($id)
    {
        Alert::findOrFail($id)->delete();

        return response()->json([
            'message' => 'Alert deleted successfully'
        ]);
    }

    public function performAction(Request $request, $id)
    {
        $alert = Alert::findOrFail($id);

        $request->validate([
            'action' => 'required|string',
            'data' => 'nullable|array'
        ]);

        // Here you would implement specific actions based on alert type
        // For example, auto-reorder, send notification, etc.

        $alert->update([
            'resolved_at' => now(),
            'read' => true
        ]);

        return response()->json([
            'message' => 'Action performed successfully',
            'alert' => $alert
        ]);
    }

    public function notificationRules()
    {
        $rules = NotificationRule::all();
        return response()->json($rules);
    }

    public function createNotificationRule(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'trigger_type' => 'required|string',
            'conditions' => 'required',
            'channels' => 'required',
            'recipients' => 'required',
            'enabled' => 'boolean'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $rule = NotificationRule::create($request->all());

        return response()->json([
            'message' => 'Notification rule created successfully',
            'rule' => $rule
        ], 201);
    }

    public function updateNotificationRule(Request $request, $id)
    {
        $rule = NotificationRule::findOrFail($id);

        $validator = Validator::make($request->all(), [
            'name' => 'sometimes|required|string|max:255',
            'description' => 'nullable|string',
            'trigger_type' => 'sometimes|required|string',
            'conditions' => 'sometimes|required',
            'channels' => 'sometimes|required',
            'recipients' => 'sometimes|required',
            'enabled' => 'boolean'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $rule->update($request->all());

        return response()->json([
            'message' => 'Notification rule updated successfully',
            'rule' => $rule
        ]);
    }

    public function deleteNotificationRule($id)
    {
        $rule = NotificationRule::findOrFail($id);
        $rule->delete();

        return response()->json([
            'message' => 'Notification rule deleted successfully'
        ]);
    }
}
