<?php

namespace App\Http\Controllers;

use App\Http\Requests\AttendanceLocationRequest;
use App\Http\Resources\AttendanceResource;
use App\Http\Resources\OfficeResource;
use App\Models\Attendance;
use App\Models\Office;
use App\Services\GeoService;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AttendanceController extends Controller
{
    private const LATE_AFTER_MINUTES = 30;          // minutes after work_start_time
    private const REQUIRE_INSIDE_BOUNDARY = false;  // true = must also be inside the office GeoJSON polygon

    // GET /api/attendance/today  -> tells the frontend which button to show
    public function today(Request $request): JsonResponse
    {
        $user = $request->user();

        $attendance = Attendance::where('user_id', $user->id)
            ->where('attendance_date', now()->toDateString())
            ->with('office:id,name')
            ->first();

        return response()->json([
            'data'          => $attendance ? new AttendanceResource($attendance) : null,
            'can_check_in'  => ! $attendance,
            'can_check_out' => $attendance && ! $attendance->check_out_at,
            'office'        => $user->office ? new OfficeResource($user->office) : null, // lat, lng, radius, geojson
        ]);
    }

    // POST /api/attendance/check-in
    public function checkIn(AttendanceLocationRequest $request): JsonResponse
    {
        $user   = $request->user();
        $office = $user->office;

        if (! $office) {
            return response()->json(['message' => 'You are not assigned to an office. Please contact an admin.'], 422);
        }

        if ($office->status !== Office::STATUS_ACTIVE) {
            return response()->json(['message' => 'Your office is currently disabled.'], 422);
        }

        $lat = (float) $request->lat;
        $lng = (float) $request->lng;

        if ($error = $this->locationError($office, $lat, $lng)) {
            return response()->json($error, 422);
        }

        $now = now(); // Malaysia time (APP_TIMEZONE)

        $lateAfter = $now->copy()
            ->setTimeFromTimeString($office->work_start_time)
            ->addMinutes(self::LATE_AFTER_MINUTES);

        try {
            $attendance = Attendance::create([
                'user_id'         => $user->id,
                'office_id'       => $office->id,
                'attendance_date' => $now->toDateString(),
                'check_in_at'     => $now,
                'check_in_lat'    => $lat,
                'check_in_lng'    => $lng,
                'status'          => $now->gt($lateAfter) ? Attendance::LATE : Attendance::ON_TIME,
            ]);
        } catch (UniqueConstraintViolationException) {
            return response()->json(['message' => 'You have already checked in today.'], 409);
        }

        return response()->json([
            'message' => 'Checked in.',
            'data'    => new AttendanceResource($attendance->load('office:id,name')),
        ], 201);
    }

    // POST /api/attendance/check-out
    public function checkOut(AttendanceLocationRequest $request): JsonResponse
    {
        $user = $request->user();

        $attendance = Attendance::where('user_id', $user->id)
            ->where('attendance_date', now()->toDateString())
            ->with('office')
            ->first();

        if (! $attendance) {
            return response()->json(['message' => 'You have not checked in today.'], 422);
        }

        if ($attendance->check_out_at) {
            return response()->json(['message' => 'You have already checked out today.'], 409);
        }

        $lat = (float) $request->lat;
        $lng = (float) $request->lng;

        if ($error = $this->locationError($attendance->office, $lat, $lng)) {
            return response()->json($error, 422);
        }

        // whereNull makes this safe against double taps: only one request can win
        $updated = Attendance::where('id', $attendance->id)
            ->whereNull('check_out_at')
            ->update([
                'check_out_at'  => now(),
                'check_out_lat' => $lat,
                'check_out_lng' => $lng,
            ]);

        if (! $updated) {
            return response()->json(['message' => 'You have already checked out today.'], 409);
        }

        return response()->json([
            'message' => 'Checked out.',
            'data'    => new AttendanceResource($attendance->fresh('office')),
        ]);
    }

    /** Returns an error payload when the user is too far away, otherwise null. */
    private function locationError(Office $office, float $lat, float $lng): ?array
    {
        $distance = GeoService::distanceMetres($lat, $lng, (float) $office->lat, (float) $office->lng);

        if ($distance > $office->radius) {
            return [
                'message'    => 'You are too far from the office to do this.',
                'distance_m' => round($distance),
                'radius_m'   => $office->radius,
            ];
        }

        if (self::REQUIRE_INSIDE_BOUNDARY && GeoService::insideGeoJson($lat, $lng, $office->geojson) === false) {
            return ['message' => 'You are outside the office boundary.'];
        }

        return null;
    }
}