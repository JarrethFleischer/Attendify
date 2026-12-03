<?php

namespace App\Http\Controllers;

use App\Http\Requests\AttendanceHistoryRequest;
use App\Http\Resources\AttendanceResource;
use App\Models\Attendance;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class AttendanceHistoryController extends Controller
{
    // GET /api/attendance/history?search=tower&status=2
    public function history(AttendanceHistoryRequest $request): AnonymousResourceCollection
    {
        $from = now()->subDays(6)->toDateString();
        $to   = now()->toDateString();

        $attendances = Attendance::query()
            ->where('user_id', $request->user()->id)
            ->whereBetween('attendance_date', [$from, $to])
            ->when($request->status, fn ($q, $v) => $q->where('status', $v))
            ->when($request->search, fn ($q, $v) => $q->whereHas(
                'office', fn ($o) => $o->where('name', 'like', "%{$v}%")
            ))
            ->with('office:id,name')
            ->orderByDesc('attendance_date')
            ->paginate($request->integer('per_page', 15))
            ->withQueryString();

        return AttendanceResource::collection($attendances);
    }

    // GET /api/attendance/chart  -> hours per day (today first) + this month's on-time rate
    public function chart(Request $request): JsonResponse
    {
        $user = $request->user();

        $records = Attendance::where('user_id', $user->id)
            ->whereBetween('attendance_date', [now()->subDays(6)->toDateString(), now()->toDateString()])
            ->get()
            ->keyBy(fn ($a) => $a->attendance_date->toDateString());

        $days = collect(range(0, 6))->map(function ($i) use ($records) {
            $date    = now()->subDays($i);
            $minutes = $records->get($date->toDateString())?->working_minutes ?? 0;

            return [
                'date'      => $date->format('d/m'),      // "25/11"
                'full_date' => $date->toDateString(),     // "2026-11-25"
                'hours'     => round($minutes / 60, 2),   // 0 when absent or not checked out
            ];
        })->values();

        $m = Attendance::where('user_id', $user->id)
            ->whereBetween('attendance_date', [now()->startOfMonth()->toDateString(), now()->endOfMonth()->toDateString()])
            ->toBase()
            ->selectRaw('COUNT(*) as total, SUM(status = ?) as on_time, SUM(status = ?) as late', [Attendance::ON_TIME, Attendance::LATE])
            ->first();

        $total  = (int) $m->total;
        $onTime = (int) $m->on_time;

        return response()->json([
            'chart' => $days,
            'month' => [
                'label'        => now()->format('F Y'),
                'total'        => $total,
                'on_time'      => $onTime,
                'late'         => (int) $m->late,
                'on_time_rate' => $total ? round($onTime / $total * 100, 1) : 0,
            ],
        ]);
    }
}