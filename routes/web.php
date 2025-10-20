<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Http\Request;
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

// Development-only: Reset admin credentials and auto-login if locked out
if (app()->environment('local')) {
    Route::get('/dev/reset-admin', function () {
        $admin = \App\Models\Admin::firstOrCreate(
            ['email' => 'admin@example.com'],
            [
                'username' => 'admin',
                'password' => Hash::make('password'),
            ]
        );
        // Force set credentials
        $admin->username = 'admin';
        $admin->email = 'admin@example.com';
        $admin->password = Hash::make('password');
        $admin->save();
        Auth::guard('admin')->login($admin);
        return response()->json(['ok' => true, 'username' => $admin->username, 'redirect' => url('/dashboard')]);
    });
}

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
    Route::get('/settings', function () { return view('dashboard'); })->name('settings');
    Route::get('/archive', function () { return view('dashboard'); })->name('archive');
    Route::get('/profile', function () { return view('dashboard'); })->name('profile');

    // Resource Routes for CRUD operations
    Route::resource('api/students', StudentController::class)->except(['create', 'edit']);
    Route::resource('api/faculty', FacultyController::class)->except(['create', 'edit']);
    Route::resource('api/departments', DepartmentController::class)->except(['create', 'edit']);
    Route::resource('api/courses', CourseController::class)->except(['create', 'edit']);
    Route::resource('api/academic-years', AcademicYearController::class)->except(['create', 'edit']);

    // Dashboard Statistics API (session-authenticated)
    Route::get('/api/dashboard/stats', function () {
        return response()->json([
            'total_students' => \App\Models\Student::where('status', 'active')->count(),
            'total_faculty' => \App\Models\Faculty::where('status', 'active')->count(),
            'total_departments' => \App\Models\Department::whereNull('archived_at')->count(),
            'total_courses' => \App\Models\Course::whereNull('archived_at')->count(),
        ]);
    });

    // Profile: current authenticated admin
    Route::get('/api/user', function (Request $request) {
        $admin = Auth::guard('admin')->user();
        if (!$admin) {
            return response()->json(['message' => 'Unauthenticated'], 401);
        }
        $name = $admin->username ?? 'Admin User';
        $first = trim(explode(' ', $name)[0] ?? '');
        $last = trim(implode(' ', array_slice(explode(' ', $name), 1)));
        return response()->json([
            'id' => $admin->getAttribute('admin_id'),
            'name' => $name,
            'first_name' => $first,
            'last_name' => $last,
            'email' => $admin->email ?? '',
            'created_at' => $admin->created_at ?? null,
        ]);
    });

    // Update profile: update email; keep username unless explicitly provided
    Route::put('/api/user', function (Request $request) {
        $admin = Auth::guard('admin')->user();
        if (!$admin) {
            return response()->json(['message' => 'Unauthenticated'], 401);
        }
        $data = $request->validate([
            'name' => ['nullable','string','max:255'],
            'first_name' => ['nullable','string','max:255'],
            'last_name' => ['nullable','string','max:255'],
            'email' => ['nullable','email','max:255'],
            'username' => ['nullable','string','max:255'],
        ]);
        // Do not derive username from name to avoid breaking logins
        if (!empty($data['username'])) {
            $admin->username = $data['username'];
        }
        if (!empty($data['email'])) $admin->email = $data['email'];
        $admin->save();
        return response()->json([
            'name' => $admin->username,
            'email' => $admin->email,
        ]);
    });

    // Change password for current admin
    Route::post('/api/user/password', function (Request $request) {
        $admin = Auth::guard('admin')->user();
        if (!$admin) {
            return response()->json(['message' => 'Unauthenticated'], 401);
        }
        $data = $request->validate([
            'current_password' => ['required','string'],
            'password' => ['required','string','min:6','confirmed'],
        ]);
        if (!Hash::check($data['current_password'], $admin->password)) {
            return response()->json(['message' => 'The provided password is incorrect.'], 422);
        }
        $admin->password = Hash::make($data['password']);
        $admin->save();
        return response()->noContent();
    });
});
