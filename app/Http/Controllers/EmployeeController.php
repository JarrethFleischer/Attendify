<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreEmployeeRequest;
use App\Http\Resources\UserResource;
use App\Mail\EmployeeCredentialsMail;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Throwable;

class EmployeeController extends Controller
{
    // POST /api/employees/register
    public function store(StoreEmployeeRequest $request): JsonResponse
    {
        $plainPassword = Str::password(12);

        try {
            $user = DB::transaction(function () use ($request, $plainPassword) {
                $data = $request->safe()->except('role');

                // Retry: two admins registering the same first letter at once could get the same number
                for ($attempt = 1; ; $attempt++) {
                    try {
                        $user = User::create([
                            ...$data,
                            'employee_id' => User::generateEmployeeId($data['first_name']),
                            'password'    => $plainPassword,   // hashed by the 'hashed' cast
                            'role'        => $request->validated('role') ?? User::ROLE_EMPLOYEE,
                            'status'      => User::STATUS_ACTIVE,
                        ]);
                        break;
                    } catch (UniqueConstraintViolationException $e) {
                        if ($attempt >= 5) {
                            throw $e;
                        }
                    }
                }

                // If this throws, the transaction rolls back and the user is not saved
                Mail::to($user->email)->send(new EmployeeCredentialsMail($user, $plainPassword));

                return $user;
            });
        } catch (Throwable $e) {
            report($e); // the real cause is in storage/logs/laravel.log

            return response()->json([
                'message' => 'Could not register the employee because the email failed to send. Nothing was saved.',
            ], 502);
        }

        return response()->json([
            'message' => 'Employee registered. Login details were emailed.',
            'data'    => new UserResource($user->load(['department:id,name', 'office:id,name'])),
        ], 201);
    }

    // PATCH /api/admin/users/{user}/deactivate
    public function deactivate(Request $request, User $user): JsonResponse
    {
        if ($request->user()->is($user)) {
            return response()->json(['message' => 'You cannot deactivate yourself.'], 422);
        }

        if (! $request->user()->isSuperAdmin() && $user->isAdmin()) {
            return response()->json(['message' => 'Only a Super Admin can deactivate an admin.'], 403);
        }

        $user->update(['status' => User::STATUS_INACTIVE]);
        $user->tokens()->delete(); // log them out immediately

        return response()->json(['message' => 'User deactivated.']);
    }
}