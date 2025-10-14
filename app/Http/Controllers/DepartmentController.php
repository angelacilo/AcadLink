<?php

namespace App\Http\Controllers;

use App\Models\Department;
use Illuminate\Http\Request;

class DepartmentController extends Controller
{
    public function index(Request $request)
    {
        $q = Department::query();
        if ($request->filled('q')) {
            $term = $request->input('q');
            $q->where('department_name', 'like', "%$term%");
        }
        return response()->json($q->orderBy('department_name')->get());
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'department_name' => 'required|string|max:150|unique:department,department_name',
            'department_head' => 'nullable|string|max:150',
        ]);
        return response()->json(Department::create($data), 201);
    }

    public function show(Department $department)
    {
        return response()->json($department);
    }

    public function update(Request $request, Department $department)
    {
        $data = $request->validate([
            'department_name' => 'sometimes|required|string|max:150|unique:department,department_name,' . $department->department_id . ',department_id',
            'department_head' => 'nullable|string|max:150',
        ]);
        $department->update($data);
        return response()->json($department);
    }

    public function destroy(Department $department)
    {
        $department->update(['archived_at' => now()]);
        return response()->json(['message' => 'Department archived']);
    }

    public function archive(Department $department)
    {
        $department->update(['archived_at' => now()]);
        return response()->json(['message' => 'Department archived successfully']);
    }

    public function restore(Department $department)
    {
        $department->update(['archived_at' => null]);
        return response()->json(['message' => 'Department restored successfully']);
    }
}


