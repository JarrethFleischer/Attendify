<?php

namespace App\Http\Controllers;

use App\Http\Requests\LeaveFilterRequest;
use App\Http\Requests\LeaveRequest;
use App\Http\Resources\LeaveResource;
use App\Models\Leave;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class LeaveController extends Controller
{
    // GET /api/leaves
    public function index(LeaveFilterRequest $request): AnonymousResourceCollection
    {
        $leaves = $request->user()->leaves()
            ->with('office:id,name')
            ->filter($request->validated())
            ->orderByDesc('start_date')
            ->paginate($request->integer('per_page', 15))
            ->withQueryString();

        return LeaveResource::collection($leaves);
    }

    // POST /api/leaves
    public function store(LeaveRequest $request): JsonResponse
    {
        $user   = $request->user();
        $isBoss = $user->isSuperAdmin(); // nobody sits above the Super Admin, so it is auto-approved

        $leave = $user->leaves()->create([
            ...$request->validated(),
            'status'      => $isBoss ? Leave::APPROVED : Leave::PENDING,
            'reviewed_by' => $isBoss ? $user->id : null,
            'reviewed_at' => $isBoss ? now() : null,
        ]);

        return response()->json([
            'message' => $isBoss ? 'Leave recorded and auto-approved.' : 'Leave application submitted.',
            'data'    => new LeaveResource($leave->load('office:id,name')),
        ], 201);
    }

    // GET /api/leaves/{leave}
    public function show(Request $request, int $leave): LeaveResource
    {
        // Always looked up through the logged-in user, so someone else's leave is a 404
        return new LeaveResource(
            $request->user()->leaves()->with('office:id,name')->findOrFail($leave)
        );
    }

    // PUT /api/leaves/{leave}
    public function update(LeaveRequest $request, int $leave): JsonResponse
    {
        $leave = $request->user()->leaves()->findOrFail($leave);

        if ($leave->status !== Leave::PENDING) {
            return response()->json(['message' => 'Only pending leave can be edited.'], 422);
        }

        $leave->update($request->validated());

        return response()->json([
            'message' => 'Leave updated.',
            'data'    => new LeaveResource($leave->load('office:id,name')),
        ]);
    }

    // DELETE /api/leaves/{leave}
    public function destroy(Request $request, int $leave): JsonResponse
    {
        $leave = $request->user()->leaves()->findOrFail($leave);

        if ($leave->status !== Leave::PENDING) {
            return response()->json(['message' => 'Only pending leave can be cancelled.'], 422);
        }

        $leave->delete();

        return response()->json(['message' => 'Leave cancelled.']);
    }

    // GET /api/leave-options  -> id and label pairs for the frontend dropdowns
    public function options(): JsonResponse
    {
        $format = fn (array $labels) => collect($labels)
            ->map(fn ($label, $id) => ['id' => $id, 'label' => $label])
            ->values();

        return response()->json([
            'leave_types' => $format(Leave::TYPE_LABELS),
            'statuses'    => $format(Leave::STATUS_LABELS),
        ]);
    }
}