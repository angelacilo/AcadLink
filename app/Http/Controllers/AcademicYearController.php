<?php

namespace App\Http\Controllers;

use App\Models\AcademicYear;
use Illuminate\Http\Request;

class AcademicYearController extends Controller
{
    public function index(Request $request)
    {
        $q = AcademicYear::query();
        if ($request->filled('q')) {
            $term = $request->input('q');
            $q->where('school_year', 'like', "%$term%");
        }
        return response()->json($q->orderBy('school_year', 'desc')->get());
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'school_year' => 'required|string|max:9|unique:academic_year,school_year',
        ]);
        return response()->json(AcademicYear::create($data), 201);
    }

    public function show(AcademicYear $academicYear)
    {
        return response()->json($academicYear);
    }

    public function update(Request $request, AcademicYear $academicYear)
    {
        $data = $request->validate([
            'school_year' => 'sometimes|required|string|max:9|unique:academic_year,school_year,' . $academicYear->academic_year_id . ',academic_year_id',
        ]);
        $academicYear->update($data);
        return response()->json($academicYear);
    }

    public function destroy(AcademicYear $academicYear)
    {
        $academicYear->update(['archived_at' => now()]);
        return response()->json(['message' => 'Academic year archived']);
    }

    public function archive(AcademicYear $academicYear)
    {
        $academicYear->update(['archived_at' => now()]);
        return response()->json(['message' => 'Academic year archived successfully']);
    }

    public function restore(AcademicYear $academicYear)
    {
        $academicYear->update(['archived_at' => null]);
        return response()->json(['message' => 'Academic year restored successfully']);
    }
}


