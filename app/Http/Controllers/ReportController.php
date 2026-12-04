<?php

namespace App\Http\Controllers;

use App\Http\Requests\AttendanceReportRequest;
use App\Http\Requests\LeaveReportRequest;
use App\Services\ReportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;

class ReportController extends Controller
{
    public function __construct(private ReportService $reports) {}

    // POST /api/admin/reports/attendance
    public function attendance(AttendanceReportRequest $request): JsonResponse
    {
        return $this->respond($this->reports->attendance($request->validated()));
    }

    // POST /api/admin/reports/leave
    public function leave(LeaveReportRequest $request): JsonResponse
    {
        return $this->respond($this->reports->leave($request->validated()));
    }

    // GET /api/reports/download/{folder}/{filename}  (signed link, no token needed)
    public function download(string $folder, string $filename)
    {
        $path = "reports/{$folder}/{$filename}";

        if (! Storage::disk('local')->exists($path)) {
            return response()->json(['message' => 'This report no longer exists. Please generate it again.'], 404);
        }

        return Storage::disk('local')->download($path, $filename, ['Content-Type' => 'text/csv']);
    }

    private function respond(?array $report): JsonResponse
    {
        if (! $report) {
            return response()->json(['message' => 'No records match these filters, so no report was generated.'], 422);
        }

        return response()->json([
            'message' => 'Report generated.',
            'data'    => $report,
        ]);
    }
}