<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AdminAttendanceController;
use App\Http\Controllers\AdminLeaveController;
use App\Http\Controllers\AttendanceController;
use App\Http\Controllers\AttendanceHistoryController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\DepartmentController;
use App\Http\Controllers\EmployeeController;
use App\Http\Controllers\LeaveController;
use App\Http\Controllers\OfficeController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\UserController;

// Public
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');

Route::get('/reports/download/{folder}/{filename}', [ReportController::class, 'download'])
    ->name('reports.download')
    ->middleware('signed')
    ->where([
        'folder'   => '[0-9a-f\-]{36}',
        'filename' => '[A-Za-z0-9_\-]+\.csv',
    ]);

// Any logged-in user
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);

    Route::post('/update-profile', [ProfileController::class, 'update']);
    Route::post('/update-password', [ProfileController::class, 'changePassword'])->middleware('throttle:5,1');

    Route::apiResource('leaves', LeaveController::class);
    Route::get('/leave-options', [LeaveController::class, 'options']);
    Route::get('/offices', [OfficeController::class, 'active']);
    Route::get('/departments', [DepartmentController::class, 'active']);

    Route::prefix('attendance')->group(function () {
        Route::get('/today', [AttendanceController::class, 'today']);
        Route::post('/check-in', [AttendanceController::class, 'checkIn']);
        Route::post('/check-out', [AttendanceController::class, 'checkOut']);
        Route::get('/history', [AttendanceHistoryController::class, 'history']);
        Route::get('/chart', [AttendanceHistoryController::class, 'chart']);
    });
});

// Admin and Super Admin only
Route::middleware(['auth:sanctum', 'admin'])->group(function () {
    Route::post('/employees/register', [EmployeeController::class, 'store']);

    Route::prefix('admin')->group(function () {
        Route::get('/employees/{user}/leaves', [AdminLeaveController::class, 'employeeLeaves']);
        Route::get('/employees', [AdminLeaveController::class, 'employees']);
        Route::get('/leaves', [AdminLeaveController::class, 'index']);
        Route::get('/leaves/{leave}', [AdminLeaveController::class, 'show']);
        Route::post('/leaves/{leave}/review', [AdminLeaveController::class, 'review']);

        Route::apiResource('offices', OfficeController::class);
        Route::apiResource('departments', DepartmentController::class);

        Route::post('/reports/attendance', [ReportController::class, 'attendance']);
        Route::post('/reports/leave', [ReportController::class, 'leave']);
        Route::get('/attendances', [AdminAttendanceController::class, 'index']);

        Route::get('/staff', [UserController::class, 'index']);
        Route::get('/staff/{user}', [UserController::class, 'show']);
        Route::patch('/users/{user}/deactivate', [EmployeeController::class, 'deactivate']);
    });
});