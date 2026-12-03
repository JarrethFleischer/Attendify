<?php

namespace App\Http\Controllers;

use App\Http\Requests\LeaveFilterRequest;
use App\Http\Requests\ReviewLeaveRequest;
use App\Http\Resources\LeaveResource;
use App\Http\Resources\UserResource;
use App\Models\Leave;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class AdminLeaveController extends Controller
{
    // GET /api/admin/employees?search=ali&status=1   (role 2 only; the full staff list is /admin/staff)
    public function employees(Request $request): AnonymousResourceCollection
    {
        $request->validate([
            'search'   => ['nullable', 'string', 'max:100'],
            'status'   => ['nullable', 'in:1,2'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $employees = User::query()
            ->with(['department:id,name', 'office:id,name'])
            ->where('role', User::ROLE_EMPLOYEE)
            ->when($request->status, fn ($q, $v) => $q->where('status', $v))
            ->when($request->search, fn ($q, $v) => $q->where(function ($q) use ($v) {
                $q->where('first_name', 'like', "%{$v}%")
                  ->orWhere('last_name', 'like', "%{$v}%")
                  ->orWhere('email', 'like', "%{$v}%")
                  ->orWhere('employee_id', 'like', "%{$v}%");
            }))
            ->withCount('leaves')
            ->orderBy('first_name')
            ->paginate($request->integer('per_page', 15))
            ->withQueryString();

        return UserResource::collection($employees);
    }

    // GET /api/admin/leaves?user_id=5&employee_id=EMP-A001&status=1&leave_type=1&date_from=2026-12-01&date_to=2026-12-31&search=ali
    public function index(LeaveFilterRequest $request): AnonymousResourceCollection
    {
        $leaves = Leave::query()
            ->with(['user:id,employee_id,first_name,last_name,email,role', 'office:id,name'])
            ->when($request->user_id, fn ($q, $v) => $q->where('user_id', $v))
            ->when($request->employee_id, fn ($q, $v) => $q->whereHas(
                'user', fn ($u) => $u->where('employee_id', $v)
            ))
            ->filter($request->validated(), searchEmployee: true)
            ->orderByDesc('start_date')
            ->paginate($request->integer('per_page', 15))
            ->withQueryString();

        return LeaveResource::collection($leaves);
    }

    // GET /api/admin/leaves/{leave}
    public function show(Leave $leave): LeaveResource
    {
        return new LeaveResource(
            $leave->load([
                'user:id,employee_id,first_name,last_name,email,role',
                'office:id,name',
                'reviewer:id,first_name,last_name',
            ])
        );
    }

    // POST /api/admin/leaves/{leave}/review
    public function review(ReviewLeaveRequest $request, Leave $leave): JsonResponse
    {
        $reviewer = $request->user();

        if ($leave->status !== Leave::PENDING) {
            return response()->json(['message' => 'This leave has already been reviewed.'], 422);
        }

        if ($leave->user_id === $reviewer->id) {
            return response()->json(['message' => 'You cannot review your own leave.'], 422);
        }

        // An admin's leave can only be reviewed by a Super Admin
        $ownerRole = User::whereKey($leave->user_id)->value('role');

        if ($ownerRole !== User::ROLE_EMPLOYEE && ! $reviewer->isSuperAdmin()) {
            return response()->json(['message' => "Only a Super Admin can review an admin's leave."], 403);
        }

        $leave->update([
            'status'      => $request->status,
            'reviewed_by' => $reviewer->id,
            'reviewed_at' => now(),
        ]);

        return response()->json([
            'message' => 'Leave reviewed.',
            'data'    => new LeaveResource($leave->load([
                'user:id,employee_id,first_name,last_name,email,role',
                'reviewer:id,first_name,last_name',
            ])),
        ]);
    }

    // GET /api/admin/employees/{user}/leaves   ({user} is a USER id, not a leave id)
    public function employeeLeaves(LeaveFilterRequest $request, User $user): JsonResponse
    {
        $user->load(['department:id,name', 'office:id,name']);

        $leaves = $user->leaves()
            ->with(['office:id,name', 'user:id,employee_id,first_name,last_name,email,role'])
            ->filter($request->validated())
            ->orderByDesc('start_date')
            ->paginate($request->integer('per_page', 15))
            ->withQueryString();

        $approvedDays = $user->leaves()
            ->where('status', Leave::APPROVED)
            ->whereYear('start_date', now()->year)
            ->get(['start_date', 'end_date'])
            ->sum(fn ($l) => abs($l->start_date->diffInDays($l->end_date)) + 1);

        return response()->json([
            'employee' => new UserResource($user),
            'summary'  => [
                'total'                        => $user->leaves()->count(),
                'pending'                      => $user->leaves()->where('status', Leave::PENDING)->count(),
                'approved'                     => $user->leaves()->where('status', Leave::APPROVED)->count(),
                'rejected'                     => $user->leaves()->where('status', Leave::REJECTED)->count(),
                'approved_days_' . now()->year => (int) $approvedDays,
            ],
            'leaves'   => LeaveResource::collection($leaves)->response()->getData(true),
        ]);
    }
}