<?php

namespace App\Http\Controllers;

use App\Models\Course;
use Illuminate\Http\Request;

class CourseController extends Controller
{
    public function index(Request $request)
    {
        $q = Course::with('department');
        if ($request->filled('department_id')) {
            $q->where('department_id', $request->integer('department_id'));
        }
        if ($request->filled('q')) {
            $term = $request->input('q');
            $q->where('course_name', 'like', "%$term%");
        }
        return response()->json($q->orderBy('course_name')->get());
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'course_name' => 'required|string|max:150|unique:course,course_name',
            'department_id' => 'required|integer|exists:department,department_id',
        ]);
        return response()->json(Course::create($data), 201);
    }

    public function show(Course $course)
    {
        return response()->json($course);
    }

    public function update(Request $request, Course $course)
    {
        $data = $request->validate([
            'course_name' => 'sometimes|required|string|max:150|unique:course,course_name,' . $course->course_id . ',course_id',
            'department_id' => 'sometimes|required|integer|exists:department,department_id',
        ]);
        $course->update($data);
        return response()->json($course);
    }

    public function destroy(Course $course)
    {
        $course->update(['archived_at' => now()]);
        return response()->json(['message' => 'Course archived']);
    }

    public function archive(Course $course)
    {
        $course->update(['archived_at' => now()]);
        return response()->json(['message' => 'Course archived successfully']);
    }

    public function restore(Course $course)
    {
        $course->update(['archived_at' => null]);
        return response()->json(['message' => 'Course restored successfully']);
    }
}


