<?php

namespace App\Http\Controllers;

use App\Http\Requests\OfficeFilterRequest;
use App\Http\Requests\OfficeRequest;
use App\Http\Resources\OfficeResource;
use App\Models\Office;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class OfficeController extends Controller
{
    // GET /api/admin/offices?search=tower&status=1
    public function index(OfficeFilterRequest $request): AnonymousResourceCollection
    {
        $offices = Office::query()
            ->filter($request->validated())
            ->orderBy('name')
            ->paginate($request->integer('per_page', 15))
            ->withQueryString();

        return OfficeResource::collection($offices);
    }

    // POST /api/admin/offices
    public function store(OfficeRequest $request): JsonResponse
    {
        $office = Office::create([
            ...$request->validated(),
            'status' => $request->validated('status') ?? Office::STATUS_ACTIVE,
        ]);

        return response()->json([
            'message' => 'Office created.',
            'data'    => new OfficeResource($office),
        ], 201);
    }

    // GET /api/admin/offices/{office}
    public function show(Office $office): OfficeResource
    {
        return new OfficeResource($office);
    }

    // PUT /api/admin/offices/{office}
    public function update(OfficeRequest $request, Office $office): JsonResponse
    {
        $office->update($request->validated());

        return response()->json([
            'message' => 'Office updated.',
            'data'    => new OfficeResource($office),
        ]);
    }

    // DELETE /api/admin/offices/{office}  -> disables, never deletes
    public function destroy(Office $office): JsonResponse
    {
        if ($office->status === Office::STATUS_DISABLED) {
            return response()->json(['message' => 'This office is already disabled.'], 422);
        }

        $office->update(['status' => Office::STATUS_DISABLED]);

        return response()->json([
            'message' => 'Office disabled.',
            'data'    => new OfficeResource($office),
        ]);
    }

    // GET /api/offices -> active only, for dropdowns (any role)
    public function active(): AnonymousResourceCollection
    {
        return OfficeResource::collection(
            Office::where('status', Office::STATUS_ACTIVE)->orderBy('name')->get()
        );
    }
}