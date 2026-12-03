<?php

namespace App\Http\Controllers;

use App\Http\Requests\DepartmentRequest;
use App\Http\Resources\DepartmentResource;
use App\Models\Department;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class DepartmentController extends Controller
{
    // GET /api/admin/departments?search=net&status=1
    public function index(Request $request): AnonymousResourceCollection
    {
        $request->validate([
            'search'   => ['nullable', 'string', 'max:100'],
            'status'   => ['nullable', 'in:1,2'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $departments = Department::query()
            ->when($request->status, fn ($q, $v) => $q->where('status', $v))
            ->when($request->search, fn ($q, $v) => $q->where('name', 'like', "%{$v}%"))
            ->orderBy('name')
            ->paginate($request->integer('per_page', 15))
            ->withQueryString();

        return DepartmentResource::collection($departments);
    }

    // POST /api/admin/departments
    public function store(DepartmentRequest $request): JsonResponse
    {
        $department = Department::create([
            'name'   => $request->name,
            'status' => $request->validated('status') ?? Department::STATUS_ACTIVE,
        ]);

        return response()->json([
            'message' => 'Department created.',
            'data'    => new DepartmentResource($department),
        ], 201);
    }

    // GET /api/admin/departments/{department}
    public function show(Department $department): DepartmentResource
    {
        return new DepartmentResource($department);
    }

    // PUT /api/admin/departments/{department}
    public function update(DepartmentRequest $request, Department $department): JsonResponse
    {
        $department->update($request->validated());

        return response()->json([
            'message' => 'Department updated.',
            'data'    => new DepartmentResource($department),
        ]);
    }

    // DELETE /api/admin/departments/{department}  -> sets status = 2, never deletes
    public function destroy(Department $department): JsonResponse
    {
        if ($department->status === Department::STATUS_INACTIVE) {
            return response()->json(['message' => 'This department is already inactive.'], 422);
        }

        $department->update(['status' => Department::STATUS_INACTIVE]);

        return response()->json([
            'message' => 'Department set to inactive.',
            'data'    => new DepartmentResource($department),
        ]);
    }

    // GET /api/departments -> active only, for dropdowns (any role)
    public function active(): AnonymousResourceCollection
    {
        return DepartmentResource::collection(
            Department::where('status', Department::STATUS_ACTIVE)->orderBy('name')->get()
        );
    }
}