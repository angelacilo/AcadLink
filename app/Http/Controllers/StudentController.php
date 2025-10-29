<?php

namespace App\Http\Controllers;

use App\Models\Student;
use Illuminate\Http\Request;

class StudentController extends Controller
{
    public function index(Request $request)
    {
        $query = Student::with(['department', 'course', 'academicYear']);

        if ($request->filled('department_id')) {
            $query->where('department_id', $request->integer('department_id'));
        }
        if ($request->filled('course_id')) {
            $query->where('course_id', $request->integer('course_id'));
        }
        if ($request->filled('q')) {
            $q = $request->input('q');
            $query->where(function ($w) use ($q) {
                $w->where('last_name', 'like', "%$q%")
                  ->orWhere('first_name', 'like', "%$q%")
                  ->orWhere('email_address', 'like', "%$q%");
            });
        }

        $students = $query->get()->map(function ($item) {
            return [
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
                'status' => $item->status,
                'department_id' => $item->department_id,
                'department_name' => $item->department->department_name ?? 'N/A',
                'course_id' => $item->course_id,
                'course_name' => $item->course->course_name ?? 'N/A',
                'academic_year_id' => $item->academic_year_id,
                'academic_year_name' => $item->academicYear->school_year ?? 'N/A',
                'year_level' => $item->year_level,
                'created_at' => $item->created_at,
                'updated_at' => $item->updated_at,
                'archived_at' => $item->archived_at,
            ];
        });

        return response()->json($students);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'first_name' => 'required|string|max:100',
            'middle_name' => 'nullable|string|max:100',
            'last_name' => 'required|string|max:100',
            'suffix' => 'nullable|string|max:20',
            'date_of_birth' => 'nullable|date',
            'sex' => 'nullable|in:Male,Female,Other',
            'email_address' => 'required|email|unique:student,email_address',
            'phone_number' => 'nullable|string|max:25',
            'address' => 'nullable|string',
            'status' => 'nullable|in:active,archived',
            'department_id' => 'required|integer|exists:department,department_id',
            'course_id' => 'required|integer|exists:course,course_id',
            'academic_year_id' => 'required|integer|exists:academic_year,academic_year_id',
            'year_level' => 'nullable|integer|min:1|max:10', 
        ]);

        // Set default status if not provided
        if (!isset($data['status'])) {
            $data['status'] = 'active';
        }

        $student = Student::create($data);
        
        // Load relationships and return complete data
        $student->load(['department', 'course', 'academicYear']);
        
        return response()->json([
            'student_id' => $student->student_id,
            'first_name' => $student->first_name,
            'middle_name' => $student->middle_name,
            'last_name' => $student->last_name,
            'suffix' => $student->suffix,
            'date_of_birth' => $student->date_of_birth,
            'sex' => $student->sex,
            'email_address' => $student->email_address,
            'phone_number' => $student->phone_number,
            'address' => $student->address,
            'status' => $student->status,
            'department_id' => $student->department_id,
            'department_name' => $student->department->department_name ?? 'N/A',
            'course_id' => $student->course_id,
            'course_name' => $student->course->course_name ?? 'N/A',
            'academic_year_id' => $student->academic_year_id,
            'academic_year_name' => $student->academicYear->school_year ?? 'N/A',
            'year_level' => $student->year_level,
            'created_at' => $student->created_at,
            'updated_at' => $student->updated_at,
            'archived_at' => $student->archived_at,
        ], 201);
    }

    public function show(Student $student)
    {
        return response()->json($student);
    }

    public function update(Request $request, Student $student)
    {
        $data = $request->validate([
            'first_name' => 'sometimes|required|string|max:100',
            'middle_name' => 'nullable|string|max:100',
            'last_name' => 'sometimes|required|string|max:100',
            'suffix' => 'nullable|string|max:20',
            'date_of_birth' => 'nullable|date',
            'sex' => 'nullable|in:Male,Female,Other',
            'email_address' => 'sometimes|required|email|unique:student,email_address,' . $student->student_id . ',student_id',
            'phone_number' => 'nullable|string|max:25',
            'address' => 'nullable|string',
            'status' => 'nullable|in:active,archived',
            'department_id' => 'sometimes|required|integer|exists:department,department_id',
            'course_id' => 'sometimes|required|integer|exists:course,course_id',
            'academic_year_id' => 'sometimes|required|integer|exists:academic_year,academic_year_id',
            'year_level' => 'nullable|integer|min:1|max:10',
        ]);

        $student->update($data);
        
        // Load relationships and return complete data
        $student->load(['department', 'course', 'academicYear']);
        
        return response()->json([
            'student_id' => $student->student_id,
            'first_name' => $student->first_name,
            'middle_name' => $student->middle_name,
            'last_name' => $student->last_name,
            'suffix' => $student->suffix,
            'date_of_birth' => $student->date_of_birth,
            'sex' => $student->sex,
            'email_address' => $student->email_address,
            'phone_number' => $student->phone_number,
            'address' => $student->address,
            'status' => $student->status,
            'department_id' => $student->department_id,
            'department_name' => $student->department->department_name ?? 'N/A',
            'course_id' => $student->course_id,
            'course_name' => $student->course->course_name ?? 'N/A',
            'academic_year_id' => $student->academic_year_id,
            'academic_year_name' => $student->academicYear->school_year ?? 'N/A',
            'year_level' => $student->year_level,
            'created_at' => $student->created_at,
            'updated_at' => $student->updated_at,
            'archived_at' => $student->archived_at,
        ]);
    }

    public function destroy(Student $student)
    {
        $student->update(['status' => 'archived', 'archived_at' => now()]);
        return response()->json(['message' => 'Student archived']);
    }

    public function archive(Student $student)
    {
        $student->update(['status' => 'archived', 'archived_at' => now()]);
        return response()->json(['message' => 'Student archived successfully']);
    }

    public function restore(Student $student)
    {
        $student->update(['status' => 'active', 'archived_at' => null]);
        return response()->json(['message' => 'Student restored successfully']);
    }
}


