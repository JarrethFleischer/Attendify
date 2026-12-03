<?php

namespace App\Http\Controllers;

use App\Http\Requests\AdminAttendanceFilterRequest;
use App\Http\Resources\AdminAttendanceResource;
use App\Models\Attendance;
use App\Support\DateFormat;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;

class AdminAttendanceController extends Controller
{
    // GET /api/admin/attendances?search=ali&date_from=2026-11-01&date_to=2026-11-30&department_id=3&status=2
    public function index(AdminAttendanceFilterRequest $request): JsonResponse
    {
        // No dates sent = the current month
        $from = $request->date_from
            ? Carbon::parse($request->date_from)
            : ($request->date_to ? Carbon::parse($request->date_to)->startOfMonth() : now()->startOfMonth());

        $to = $request->date_to
            ? Carbon::parse($request->date_to)
            : ($request->date_from ? Carbon::parse($request->date_from)->endOfMonth() : now()->endOfMonth());

        $query = Attendance::query()
            ->whereBetween('attendance_date', [$from->toDateString(), $to->toDateString()])
            ->when($request->status, fn ($q, $v) => $q->where('status', $v))
            ->when($request->department_id, fn ($q, $v) => $q->whereHas(
                'user', fn ($u) => $u->where('department_id', $v)
            ))
            ->when($request->search, fn ($q, $v) => $q->whereHas('user', fn ($u) => $u->where(function ($u) use ($v) {
                $u->where('first_name', 'like', "%{$v}%")
                  ->orWhere('last_name', 'like', "%{$v}%")
                  ->orWhereRaw("CONCAT(first_name, ' ', last_name) like ?", ["%{$v}%"])
                  ->orWhere('employee_id', 'like', "%{$v}%");
            })));

        // Totals over everything the filters match, not just this page
        $s = (clone $query)->toBase()
            ->selectRaw(
                'COUNT(*) as total,
                 SUM(status = ?) as on_time,
                 SUM(status = ?) as late,
                 COALESCE(SUM(TIMESTAMPDIFF(MINUTE, check_in_at, check_out_at)), 0) as minutes',
                [Attendance::ON_TIME, Attendance::LATE]
            )
            ->first();

        $total   = (int) $s->total;
        $onTime  = (int) $s->on_time;
        $minutes = (int) $s->minutes;

        $rows = $query
            ->with(['user:id,employee_id,first_name,last_name,department_id', 'user.department:id,name'])
            ->orderByDesc('attendance_date')
            ->orderByDesc('check_in_at')
            ->paginate($request->integer('per_page', 15))
            ->withQueryString();

        return response()->json([
            'summary' => [
                'period'         => ['from' => DateFormat::date($from), 'to' => DateFormat::date($to)],
                'total_records'  => $total,
                'on_time_count'  => $onTime,
                'on_time_rate'   => $total ? round($onTime / $total * 100, 1) : 0,
                'late_count'     => (int) $s->late,
                'total_hours'    => round($minutes / 60, 2),
                'total_duration' => sprintf('%dh %02dm', intdiv($minutes, 60), $minutes % 60),
            ],
            'attendances' => AdminAttendanceResource::collection($rows)->response()->getData(true),
        ]);
    }
}