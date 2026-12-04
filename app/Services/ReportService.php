<?php

namespace App\Services;

use App\Models\Attendance;
use App\Models\Leave;
use App\Models\User;
use App\Support\DateFormat;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;

class ReportService
{
    private const LINK_MINUTES = 30;

    // ---------------------------------------------------------------- attendance
    public function attendance(array $f): ?array
    {
        $rows = DB::table('attendances as a')
            ->join('users as u', 'u.id', '=', 'a.user_id')
            ->leftJoin('offices as o', 'o.id', '=', 'a.office_id')
            ->leftJoin('departments as d', 'd.id', '=', 'u.department_id')
            ->select(
                'u.employee_id', 'u.first_name', 'u.last_name',
                'd.name as department_name', 'o.name as office_name',
                'a.attendance_date', 'a.check_in_at', 'a.check_out_at', 'a.status'
            )
            ->when($f['search'] ?? null, fn ($q, $v) => $this->nameSearch($q, $v))
            ->when($f['employee_id'] ?? null, fn ($q, $v) => $q->where('u.employee_id', $v))
            ->when($f['department_id'] ?? null, fn ($q, $v) => $q->where('u.department_id', $v))
            ->when($f['office_id'] ?? null, fn ($q, $v) => $q->where('a.office_id', $v))
            ->when($f['status'] ?? null, fn ($q, $v) => $q->where('a.status', $v))
            ->when($f['date_from'] ?? null, fn ($q, $v) => $q->where('a.attendance_date', '>=', $v))
            ->when($f['date_to'] ?? null, fn ($q, $v) => $q->where('a.attendance_date', '<=', $v))
            ->orderBy('a.attendance_date')
            ->orderBy('u.employee_id')
            ->cursor();

        [$folder, $dir] = $this->newFolder();
        $h = $this->openFile("{$dir}/report.tmp");

        $this->put($h, [
            'Employee ID', 'First Name', 'Last Name', 'Department', 'Office',
            'Date', 'Check In At', 'Check Out At', 'Status', 'Duration',
        ]);

        $ids = [];
        $summary = [];
        $count = 0;

        foreach ($rows as $r) {
            $count++;
            $ids[$r->employee_id] = true;

            $minutes = $r->check_out_at
                ? (int) floor(abs(Carbon::parse($r->check_in_at)->diffInMinutes($r->check_out_at)))
                : null;

            $this->put($h, [
                $r->employee_id, $r->first_name, $r->last_name,
                $r->department_name, $r->office_name,
                DateFormat::date($r->attendance_date),
                DateFormat::dateTime($r->check_in_at),
                DateFormat::dateTime($r->check_out_at),
                Attendance::STATUS_LABELS[$r->status] ?? '',
                $minutes === null ? 'N/A' : $this->duration($minutes),
            ]);

            $s = &$summary[$r->employee_id];
            $s ??= ['name' => trim("{$r->first_name} {$r->last_name}"), 'days' => 0, 'on_time' => 0, 'late' => 0, 'minutes' => 0];
            $s['days']++;
            $s['on_time'] += $r->status == Attendance::ON_TIME ? 1 : 0;
            $s['late']    += $r->status == Attendance::LATE ? 1 : 0;
            $s['minutes'] += $minutes ?? 0;
            unset($s);
        }

        if ($count === 0) {
            return $this->discard($h, $folder);
        }

        // Summary block: per-employee totals over the filtered range
        fwrite($h, "\r\n");
        $this->put($h, ['Summary']);
        $this->put($h, ['Employee ID', 'Name', 'Days Attended', 'On Time', 'Late', 'Total Duration']);
        foreach ($summary as $empId => $s) {
            $this->put($h, [$empId, $s['name'], $s['days'], $s['on_time'], $s['late'], $this->duration($s['minutes'])]);
        }

        return $this->finish($h, 'AttendanceReport', $dir, $folder, $f, $ids, $count);
    }

    // --------------------------------------------------------------------- leave
    public function leave(array $f): ?array
    {
        $rows = DB::table('leaves as l')
            ->join('users as u', 'u.id', '=', 'l.user_id')
            ->leftJoin('users as r', 'r.id', '=', 'l.reviewed_by')
            ->leftJoin('departments as d', 'd.id', '=', 'u.department_id')
            ->select(
                'u.employee_id', 'u.first_name', 'u.last_name', 'd.name as department_name',
                'l.leave_type', 'l.start_date', 'l.end_date', 'l.reason', 'l.status', 'l.created_at',
                'r.first_name as reviewer_first', 'r.last_name as reviewer_last', 'r.role as reviewer_role'
            )
            ->when($f['search'] ?? null, fn ($q, $v) => $this->nameSearch($q, $v))
            ->when($f['employee_id'] ?? null, fn ($q, $v) => $q->where('u.employee_id', $v))
            ->when($f['department_id'] ?? null, fn ($q, $v) => $q->where('u.department_id', $v))
            ->when($f['leave_type'] ?? null, fn ($q, $v) => $q->where('l.leave_type', $v))
            ->when($f['status'] ?? null, fn ($q, $v) => $q->where('l.status', $v))
            // any leave overlapping the requested range
            ->when($f['date_from'] ?? null, fn ($q, $v) => $q->where('l.end_date', '>=', $v))
            ->when($f['date_to'] ?? null, fn ($q, $v) => $q->where('l.start_date', '<=', $v))
            ->orderBy('l.start_date')
            ->orderBy('u.employee_id')
            ->cursor();

        [$folder, $dir] = $this->newFolder();
        $h = $this->openFile("{$dir}/report.tmp");

        $this->put($h, [
            'Employee ID', 'First Name', 'Last Name', 'Department', 'Leave Type',
            'Leave Date', 'Days', 'Leave Reason', 'Leave Status', 'Leave Created At',
            'Reviewed By', 'Reviewer Role',
        ]);

        $ids = [];
        $count = 0;

        foreach ($rows as $r) {
            $count++;
            $ids[$r->employee_id] = true;

            $start = Carbon::parse($r->start_date);
            $end   = Carbon::parse($r->end_date);
            $days  = (int) abs($start->diffInDays($end)) + 1;

            $leaveDate = $start->isSameDay($end)
                ? DateFormat::date($start)
                : DateFormat::date($start) . ' - ' . DateFormat::date($end);

            $reviewer = trim("{$r->reviewer_first} {$r->reviewer_last}");

            $this->put($h, [
                $r->employee_id, $r->first_name, $r->last_name, $r->department_name,
                Leave::TYPE_LABELS[$r->leave_type] ?? '',
                $leaveDate,
                $days,
                $r->reason,
                Leave::STATUS_LABELS[$r->status] ?? '',
                DateFormat::dateTime($r->created_at),
                $reviewer !== '' ? $reviewer : 'N/A',
                $r->reviewer_role ? (User::ROLE_LABELS[$r->reviewer_role] ?? '') : 'N/A',
            ]);
        }

        if ($count === 0) {
            return $this->discard($h, $folder);
        }

        return $this->finish($h, 'LeaveReport', $dir, $folder, $f, $ids, $count);
    }

    // ------------------------------------------------------------------- helpers
    private function nameSearch($query, string $v): void
    {
        $query->where(function ($q) use ($v) {
            $q->where('u.first_name', 'like', "%{$v}%")
              ->orWhere('u.last_name', 'like', "%{$v}%")
              ->orWhereRaw("CONCAT(u.first_name, ' ', u.last_name) like ?", ["%{$v}%"])
              ->orWhere('u.employee_id', 'like', "%{$v}%");
        });
    }

    private function newFolder(): array
    {
        $folder = (string) Str::uuid();
        Storage::disk('local')->makeDirectory("reports/{$folder}");

        return [$folder, Storage::disk('local')->path("reports/{$folder}")];
    }

    private function openFile(string $path)
    {
        $h = fopen($path, 'w');
        fwrite($h, "\xEF\xBB\xBF"); // UTF-8 BOM so Excel reads it correctly

        return $h;
    }

    private function put($h, array $row): void
    {
        fputcsv($h, array_map(fn ($v) => $this->safe($v), $row), ',', '"', '');
    }

    // Stops spreadsheet formula injection
    private function safe($v): string
    {
        $v = (string) ($v ?? '');

        return $v !== '' && in_array($v[0], ['=', '+', '-', '@', "\t", "\r"], true) ? "'" . $v : $v;
    }

    private function duration(int $minutes): string
    {
        return sprintf('%dh %02dm', intdiv($minutes, 60), $minutes % 60);
    }

    private function discard($h, string $folder): ?array
    {
        fclose($h);
        Storage::disk('local')->deleteDirectory("reports/{$folder}");

        return null;
    }

    private function finish($h, string $prefix, string $dir, string $folder, array $f, array $ids, int $count): array
    {
        fclose($h);

        // The employee ID goes in the name when the report is about one person
        $single = ! empty($f['employee_id'])
            ? $f['employee_id']
            : (! empty($f['search']) && count($ids) === 1 ? array_key_first($ids) : null);

        $date = now()->format('Y-m-d');
        $name = $single
            ? sprintf('%s_%s_%s.csv', $prefix, preg_replace('/[^A-Za-z0-9_-]/', '', $single), $date)
            : sprintf('%s_%s.csv', $prefix, $date);

        rename("{$dir}/report.tmp", "{$dir}/{$name}");

        $expires = now()->addMinutes(self::LINK_MINUTES);

        return [
            'filename'   => $name,
            'records'    => $count,
            'url'        => URL::temporarySignedRoute('reports.download', $expires, ['folder' => $folder, 'filename' => $name]),
            'expires_at' => DateFormat::dateTime($expires),
        ];
    }
}