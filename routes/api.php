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

// Duplicate REST endpoints intentionally disabled here.
// All app REST endpoints are defined in routes/web.php within the Web middleware
// so session-based auth (auth:admin) works with the SPA.
