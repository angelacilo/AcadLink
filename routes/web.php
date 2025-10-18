<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AdminAuthController;
use App\Http\Controllers\{StudentController,FacultyController,DepartmentController,CourseController,AcademicYearController};

/*
|--------------------------------------------------------------------------
| Web Routes
|--------------------------------------------------------------------------
|
| Here is where you can register web routes for your application. These
| routes are loaded by the RouteServiceProvider within a group which
| contains the "web" middleware group. Now create something great!
|
*/

Route::get('/', function () {
    return view('dashboard');
});

Route::middleware('guest:admin')->group(function () {
    Route::get('/login', [AdminAuthController::class, 'showLogin'])->name('login');
    Route::post('/login', [AdminAuthController::class, 'login'])->name('login.attempt');
});

Route::middleware('auth:admin')->group(function () {
    // Main Dashboard
    Route::get('/dashboard', function () { return view('dashboard'); })->name('dashboard');
    Route::post('/logout', [AdminAuthController::class, 'logout'])->name('logout');

    // Module Routes
    Route::get('/faculty', function () { return view('dashboard'); })->name('faculty');
    Route::get('/faculty/add', function () { return view('dashboard'); })->name('faculty.add');
    Route::get('/faculty/edit/{id}', function () { return view('dashboard'); })->name('faculty.edit');
    Route::get('/students', function () { return view('dashboard'); })->name('students');
    Route::get('/reporting', function () { return view('dashboard'); })->name('reporting');
    Route::get('/profile', function () { return view('dashboard'); })->name('profile');
    Route::get('/settings', function () { return view('dashboard'); })->name('settings');
    Route::get('/archive', function () { return view('dashboard'); })->name('archive');

    // Resource Routes for CRUD operations
    Route::resource('api/students', StudentController::class)->except(['create', 'edit']);
    Route::resource('api/faculty', FacultyController::class)->except(['create', 'edit']);
    Route::resource('api/departments', DepartmentController::class)->except(['create', 'edit']);
    Route::resource('api/courses', CourseController::class)->except(['create', 'edit']);
    Route::resource('api/academic-years', AcademicYearController::class)->except(['create', 'edit']);
});
