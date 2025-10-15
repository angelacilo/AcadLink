<?php

namespace App\Http\Controllers;

use App\Models\Faculty;
use Illuminate\Http\Request;

class FacultyController extends Controller
{
    public function index(Request $request)
    {
        $query = Faculty::with('department');

        if ($request->filled('department_id')) {
            $query->where('department_id', $request->integer('department_id'));
        }
        if ($request->filled('q')) {
            $q = $request->input('q');
            $query->where(function ($w) use ($q) {
                $w->where('last_name', 'like', "%$q%")
                  ->orWhere('first_name', 'like', "%$q%")
                  ->orWhere('email_address', 'like', "%$q%");
            });
        }

        $faculty = $query->get()->map(function ($item) {
            return [
                'faculty_id' => $item->faculty_id,
                'student_id' => $item->student_id,
                'first_name' => $item->first_name,
                'middle_name' => $item->middle_name,
                'last_name' => $item->last_name,
                'suffix' => $item->suffix,
                'date_of_birth' => $item->date_of_birth,
                'sex' => $item->sex,
                'email_address' => $item->email_address,
                'phone_number' => $item->phone_number,
                'address' => $item->address,
                'position' => $item->position,
                'status' => $item->status,
                'department_id' => $item->department_id,
                'department_name' => $item->department->department_name ?? 'N/A',
                'created_at' => $item->created_at,
                'updated_at' => $item->updated_at,
                'archived_at' => $item->archived_at,
            ];
        });

        return response()->json($faculty);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'faculty_id' => 'nullable|integer|unique:faculty,faculty_id',
            'student_id' => 'nullable|string|max:50',
            'first_name' => 'required|string|max:100',
            'middle_name' => 'nullable|string|max:100',
            'last_name' => 'required|string|max:100',
            'suffix' => 'nullable|string|max:20',
            'date_of_birth' => 'nullable|date',
            'sex' => 'nullable|in:Male,Female,Other',
            'email_address' => 'required|email|unique:faculty,email_address',
            'phone_number' => 'nullable|string|max:25',
            'address' => 'nullable|string',
            'position' => 'nullable|string|max:100',
            'status' => 'nullable|in:active,archived',
            'department_id' => 'required|integer|exists:department,department_id',
        ]);

        if (isset($data['status'])) {
            $data['status'] = strtolower($data['status']);
        }

        // Allow explicit faculty_id if provided
        $faculty = Faculty::create($data);
        return response()->json($faculty, 201);
    }

    public function show(Faculty $faculty)
    {
        return response()->json($faculty);
    }

    public function update(Request $request, Faculty $faculty)
    {
        $data = $request->validate([
            'faculty_id' => 'nullable|integer|unique:faculty,faculty_id,' . $faculty->faculty_id . ',faculty_id',
            'student_id' => 'nullable|string|max:50',
            'first_name' => 'sometimes|required|string|max:100',
            'middle_name' => 'nullable|string|max:100',
            'last_name' => 'sometimes|required|string|max:100',
            'suffix' => 'nullable|string|max:20',
            'date_of_birth' => 'nullable|date',
            'sex' => 'nullable|in:Male,Female,Other',
            'email_address' => 'sometimes|required|email|unique:faculty,email_address,' . $faculty->faculty_id . ',faculty_id',
            'phone_number' => 'nullable|string|max:25',
            'address' => 'nullable|string',
            'position' => 'nullable|string|max:100',
            'status' => 'nullable|in:active,archived',
            'department_id' => 'sometimes|required|integer|exists:department,department_id',
        ]);

        if (isset($data['status'])) {
            $data['status'] = strtolower($data['status']);
        }

        // If faculty_id is being changed, handle it first in a transaction
        if (isset($data['faculty_id']) && (int)$data['faculty_id'] !== (int)$faculty->faculty_id) {
            \DB::transaction(function () use ($faculty, &$data) {
                $newId = (int)$data['faculty_id'];
                unset($data['faculty_id']);
                // set new PK and save
                $faculty->faculty_id = $newId;
                $faculty->save();
                // then update remaining fields
                if (!empty($data)) {
                    $faculty->update($data);
                }
            });
        } else {
            $faculty->update($data);
        }
        return response()->json($faculty);
    }

    public function destroy(Faculty $faculty)
    {
        $faculty->update(['status' => 'archived', 'archived_at' => now()]);
        return response()->json(['message' => 'Faculty archived']);
    }

    public function archive(Faculty $faculty)
    {
        $faculty->update(['status' => 'archived', 'archived_at' => now()]);
        return response()->json(['message' => 'Faculty archived successfully']);
    }

    public function restore(Faculty $faculty)
    {
        $faculty->update(['status' => 'active', 'archived_at' => null]);
        return response()->json(['message' => 'Faculty restored successfully']);
    }
}


