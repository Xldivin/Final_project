<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\InventoryController;
use App\Http\Controllers\ForecastingController;
use App\Http\Controllers\AlertController;
use App\Http\Controllers\ReorderController;
use App\Http\Controllers\SupplierController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\PosController;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application. These
| routes are loaded by the RouteServiceProvider and all of them will
| be assigned to the "api" middleware group. Make something great!
|
*/

Route::middleware('auth:sanctum')->get('/user', function (Request $request) {
    return $request->user();
});

// Authentication Routes
Route::prefix('auth')->group(function () {
    Route::post('/signup', [AuthController::class, 'signup']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
    Route::post('/reset-password', [AuthController::class, 'resetPassword']);
    Route::post('/logout', [AuthController::class, 'logout'])->middleware('auth:sanctum');
    Route::post('/refresh', [AuthController::class, 'refresh'])->middleware('auth:sanctum');
    Route::get('/me', [AuthController::class, 'me'])->middleware('auth:sanctum');
});

// Protected Routes (require authentication)
Route::middleware('auth:sanctum')->group(function () {

    // Inventory Routes
    Route::prefix('inventory')->group(function () {
        Route::get('/', [InventoryController::class, 'index']);
        Route::post('/', [InventoryController::class, 'store']);
        Route::post('/import', [InventoryController::class, 'import']);
        Route::get('/export/{format}', [InventoryController::class, 'export']);
        Route::get('/low-stock/alerts', [InventoryController::class, 'lowStockAlerts']);
        Route::get('/categories', [InventoryController::class, 'categories']);
        Route::get('/stats/overview', [InventoryController::class, 'stats']);
        Route::get('/trends/{period}', [InventoryController::class, 'trends']);
        Route::get('/{id}', [InventoryController::class, 'show']);
        Route::put('/{id}', [InventoryController::class, 'update']);
        Route::patch('/{id}', [InventoryController::class, 'partialUpdate']);
        Route::delete('/{id}', [InventoryController::class, 'destroy']);
    });

    // Forecasting Routes
    Route::post('/forecast', [ForecastingController::class, 'forecast']);
    Route::prefix('forecasting')->group(function () {
        Route::get('/summary', [ForecastingController::class, 'summary']);
        Route::get('/models', [ForecastingController::class, 'models']);
        Route::get('/models/{id}', [ForecastingController::class, 'modelDetails']);
        Route::post('/forecast', [ForecastingController::class, 'forecast']);
        Route::post('/smart-reorder', [ForecastingController::class, 'smartReorder']);
        Route::get('/seasonality/{period}', [ForecastingController::class, 'seasonality']);
        Route::post('/train-model', [ForecastingController::class, 'trainModel']);
        Route::get('/accuracy-metrics', [ForecastingController::class, 'accuracyMetrics']);
        Route::get('/historical-data', [ForecastingController::class, 'historicalData']);
        Route::post('/predict-demand', [ForecastingController::class, 'predictDemand']);
    });

    // Alert Routes
    Route::prefix('alerts')->group(function () {
        Route::get('/', [AlertController::class, 'index']);
        Route::post('/', [AlertController::class, 'store']);
        Route::get('/unread/count', [AlertController::class, 'unreadCount']);
        Route::get('/by-category/{category}', [AlertController::class, 'byCategory']);
        Route::get('/by-type/{type}', [AlertController::class, 'byType']);
        Route::get('/notification-rules', [AlertController::class, 'notificationRules']);
        Route::post('/notification-rules', [AlertController::class, 'createNotificationRule']);
        Route::put('/notification-rules/{id}', [AlertController::class, 'updateNotificationRule']);
        Route::delete('/notification-rules/{id}', [AlertController::class, 'deleteNotificationRule']);
        Route::get('/{id}', [AlertController::class, 'show']);
        Route::put('/{id}', [AlertController::class, 'update']);
        Route::delete('/{id}', [AlertController::class, 'destroy']);
        Route::patch('/{id}/read', [AlertController::class, 'markAsRead']);
    });

    // Reorder Routes
    Route::prefix('reorders')->group(function () {
        Route::get('/', [ReorderController::class, 'index']);
        Route::post('/', [ReorderController::class, 'store']);
        Route::get('/pending', [ReorderController::class, 'pending']);
        Route::get('/history', [ReorderController::class, 'history']);
        Route::get('/low-stock-alerts', [ReorderController::class, 'lowStockAlerts']);
        Route::get('/thresholds', [ReorderController::class, 'thresholds']);
        Route::put('/thresholds', [ReorderController::class, 'updateThresholds']);
        Route::get('/auto-suggestions', [ReorderController::class, 'autoSuggestions']);
        Route::get('/{id}', [ReorderController::class, 'show']);
        Route::put('/{id}', [ReorderController::class, 'update']);
        Route::delete('/{id}', [ReorderController::class, 'destroy']);
        Route::patch('/{id}/approve', [ReorderController::class, 'approve']);
        Route::patch('/{id}/accept', [ReorderController::class, 'accept']);
        Route::patch('/{id}/reject', [ReorderController::class, 'reject']);
        Route::patch('/{id}/ship', [ReorderController::class, 'ship']);
    });

    // Supplier Routes
    Route::prefix('suppliers')->group(function () {
        Route::get('/', [SupplierController::class, 'index']);
        Route::post('/', [SupplierController::class, 'store']);
        Route::get('/performance/metrics', [SupplierController::class, 'performanceMetrics']);
        Route::get('/search', [SupplierController::class, 'search']);
        Route::get('/categories', [SupplierController::class, 'categories']);
        Route::get('/communications/logs', [SupplierController::class, 'communications']);
        Route::get('/{id}', [SupplierController::class, 'show']);
        Route::put('/{id}', [SupplierController::class, 'update']);
        Route::delete('/{id}', [SupplierController::class, 'destroy']);
        Route::get('/{id}/performance', [SupplierController::class, 'performance']);
        Route::get('/{id}/orders', [SupplierController::class, 'orders']);
        Route::post('/{id}/contact', [SupplierController::class, 'contact']);
        Route::get('/{id}/communications', [SupplierController::class, 'communications']);
    });

    // Report Routes
    Route::prefix('reports')->group(function () {
        Route::get('/', [ReportController::class, 'index']);
        Route::post('/', [ReportController::class, 'store']);
        Route::get('/templates', [ReportController::class, 'templates']);
        Route::post('/generate/{type}', [ReportController::class, 'generate']);
        Route::get('/scheduled', [ReportController::class, 'scheduled']);
        Route::delete('/scheduled/{id}', [ReportController::class, 'deleteScheduled']);
        Route::get('/{id}', [ReportController::class, 'show']);
        Route::put('/{id}', [ReportController::class, 'update']);
        Route::delete('/{id}', [ReportController::class, 'destroy']);
        Route::get('/{id}/download', [ReportController::class, 'download']);
        Route::post('/{id}/schedule', [ReportController::class, 'schedule']);
    });

    // User Management Routes
    Route::prefix('users')->group(function () {
        Route::get('/', [UserController::class, 'index']);
        Route::post('/', [UserController::class, 'store']);
        Route::get('/roles', [UserController::class, 'roles']);
        Route::post('/roles', [UserController::class, 'createRole']);
        Route::put('/roles/{id}', [UserController::class, 'updateRole']);
        Route::get('/activity', [UserController::class, 'activity']);
        Route::get('/security-settings', [UserController::class, 'securitySettings']);
        Route::put('/security-settings', [UserController::class, 'updateSecuritySettings']);
        Route::get('/{id}', [UserController::class, 'show']);
        Route::put('/{id}', [UserController::class, 'update']);
        Route::delete('/{id}', [UserController::class, 'destroy']);
        Route::patch('/{id}/mfa', [UserController::class, 'toggleMfa']);
        Route::patch('/{id}/role', [UserController::class, 'changeRole']);
    });

    // Dashboard Routes
    Route::prefix('dashboard')->group(function () {
        Route::get('/stats', [DashboardController::class, 'stats']);
        Route::get('/charts/inventory-trends', [DashboardController::class, 'inventoryTrends']);
        Route::get('/charts/sales-forecast', [DashboardController::class, 'salesForecast']);
        Route::get('/recent-activity', [DashboardController::class, 'recentActivity']);
    });

    // Point of Sale Routes
    Route::prefix('pos')->group(function () {
        Route::get('/transactions', [PosController::class, 'index']);
        Route::post('/checkout', [PosController::class, 'checkout']);
    });

});
