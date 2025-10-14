<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\{StudentController,FacultyController,DepartmentController,CourseController,AcademicYearController};

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application. These
| routes are loaded by the RouteServiceProvider within a group which
| is assigned the "api" middleware group. Enjoy building your API!
|
*/

// Public routes
Route::middleware('auth:sanctum')->get('/user', function (Request $request) {
    return $request->user();
});

// Protected API routes
Route::middleware('auth:admin')->group(function () {
    
    // Students API
    Route::prefix('students')->group(function () {
        Route::get('/', [StudentController::class, 'index']);           // GET /api/students
        Route::post('/', [StudentController::class, 'store']);          // POST /api/students
        Route::get('/{id}', [StudentController::class, 'show']);        // GET /api/students/{id}
        Route::put('/{id}', [StudentController::class, 'update']);      // PUT /api/students/{id}
        Route::delete('/{id}', [StudentController::class, 'destroy']);  // DELETE /api/students/{id}
        Route::post('/{id}/archive', [StudentController::class, 'archive']); // POST /api/students/{id}/archive
        Route::post('/{id}/restore', [StudentController::class, 'restore']); // POST /api/students/{id}/restore
    });

    // Faculty API
    Route::prefix('faculty')->group(function () {
        Route::get('/', [FacultyController::class, 'index']);           // GET /api/faculty
        Route::post('/', [FacultyController::class, 'store']);          // POST /api/faculty
        Route::get('/{id}', [FacultyController::class, 'show']);        // GET /api/faculty/{id}
        Route::put('/{id}', [FacultyController::class, 'update']);      // PUT /api/faculty/{id}
        Route::delete('/{id}', [FacultyController::class, 'destroy']);  // DELETE /api/faculty/{id}
        Route::post('/{id}/archive', [FacultyController::class, 'archive']); // POST /api/faculty/{id}/archive
        Route::post('/{id}/restore', [FacultyController::class, 'restore']); // POST /api/faculty/{id}/restore
    });

    // Departments API
    Route::prefix('departments')->group(function () {
        Route::get('/', [DepartmentController::class, 'index']);         // GET /api/departments
        Route::post('/', [DepartmentController::class, 'store']);        // POST /api/departments
        Route::get('/{id}', [DepartmentController::class, 'show']);      // GET /api/departments/{id}
        Route::put('/{id}', [DepartmentController::class, 'update']);    // PUT /api/departments/{id}
        Route::delete('/{id}', [DepartmentController::class, 'destroy']); // DELETE /api/departments/{id}
        Route::post('/{id}/archive', [DepartmentController::class, 'archive']); // POST /api/departments/{id}/archive
        Route::post('/{id}/restore', [DepartmentController::class, 'restore']); // POST /api/departments/{id}/restore
    });

    // Courses API
    Route::prefix('courses')->group(function () {
        Route::get('/', [CourseController::class, 'index']);            // GET /api/courses
        Route::post('/', [CourseController::class, 'store']);           // POST /api/courses
        Route::get('/{id}', [CourseController::class, 'show']);         // GET /api/courses/{id}
        Route::put('/{id}', [CourseController::class, 'update']);       // PUT /api/courses/{id}
        Route::delete('/{id}', [CourseController::class, 'destroy']);   // DELETE /api/courses/{id}
        Route::post('/{id}/archive', [CourseController::class, 'archive']); // POST /api/courses/{id}/archive
        Route::post('/{id}/restore', [CourseController::class, 'restore']); // POST /api/courses/{id}/restore
    });

    // Academic Years API
    Route::prefix('academic-years')->group(function () {
        Route::get('/', [AcademicYearController::class, 'index']);      // GET /api/academic-years
        Route::post('/', [AcademicYearController::class, 'store']);     // POST /api/academic-years
        Route::get('/{id}', [AcademicYearController::class, 'show']);   // GET /api/academic-years/{id}
        Route::put('/{id}', [AcademicYearController::class, 'update']); // PUT /api/academic-years/{id}
        Route::delete('/{id}', [AcademicYearController::class, 'destroy']); // DELETE /api/academic-years/{id}
        Route::post('/{id}/archive', [AcademicYearController::class, 'archive']); // POST /api/academic-years/{id}/archive
        Route::post('/{id}/restore', [AcademicYearController::class, 'restore']); // POST /api/academic-years/{id}/restore
    });

    // Dashboard Statistics API
    Route::get('/dashboard/stats', function () {
        return response()->json([
            'total_students' => \App\Models\Student::where('status', 'active')->count(),
            'total_faculty' => \App\Models\Faculty::where('status', 'active')->count(),
            'total_departments' => \App\Models\Department::whereNull('archived_at')->count(),
            'total_courses' => \App\Models\Course::whereNull('archived_at')->count(),
        ]);
    });
});
