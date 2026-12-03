<?php

namespace App\Http\Controllers;

use App\Http\Requests\StaffFilterRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class UserController extends Controller
{
    // GET /api/admin/staff?search=ali&role=1&status=1&department_id=3&office_id=1
    public function index(StaffFilterRequest $request): AnonymousResourceCollection
    {
        $staff = User::query()
            ->with(['department:id,name', 'office:id,name'])
            ->withCount('leaves')
            ->when($request->role, fn ($q, $v) => $q->where('role', $v))
            ->when($request->status, fn ($q, $v) => $q->where('status', $v))
            ->when($request->department_id, fn ($q, $v) => $q->where('department_id', $v))
            ->when($request->office_id, fn ($q, $v) => $q->where('office_id', $v))
            ->when($request->search, fn ($q, $v) => $q->where(function ($q) use ($v) {
                $q->where('first_name', 'like', "%{$v}%")
                  ->orWhere('last_name', 'like', "%{$v}%")
                  ->orWhereRaw("CONCAT(first_name, ' ', last_name) like ?", ["%{$v}%"])
                  ->orWhere('email', 'like', "%{$v}%")
                  ->orWhere('employee_id', 'like', "%{$v}%")
                  ->orWhere('phone', 'like', "%{$v}%");
            }))
            ->orderBy('first_name')
            ->paginate($request->integer('per_page', 15))
            ->withQueryString();

        return UserResource::collection($staff);
    }

    // GET /api/admin/staff/{user}
    public function show(User $user): UserResource
    {
        return new UserResource(
            $user->load(['department:id,name', 'office:id,name'])->loadCount('leaves')
        );
    }
}