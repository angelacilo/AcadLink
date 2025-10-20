<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class AdminAuthController extends Controller
{
    public function showLogin()
    {
        if (Auth::guard('admin')->check()) {
            return redirect()->route('dashboard');
        }
        return view('dashboard');
    }

    public function login(Request $request)
    {
        $credentials = $request->validate([
            'username' => 'required_without:email|string',
            'email' => 'required_without:username|email',
            'password' => 'required|string',
        ]);

        $field = isset($credentials['email']) ? 'email' : 'username';
        $attempt = Auth::guard('admin')->attempt([
            $field => $credentials[$field],
            'password' => $credentials['password'],
        ], $request->boolean('remember'));

        if ($attempt) {
            $request->session()->regenerate();
            if ($request->expectsJson()) {
                return response()->json([
                    'ok' => true,
                    'redirect' => url('/dashboard'),
                ]);
            }
            return redirect()->intended('/dashboard');
        }

        // If the request expects JSON (AJAX/fetch), return a JSON error so frontend can display it
        if ($request->expectsJson()) {
            return response()->json(['message' => 'Invalid credentials'], 422);
        }

        return back()->withErrors(['login' => 'Invalid credentials'])->onlyInput($field);
    }

    public function logout(Request $request)
    {
        Auth::guard('admin')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();
        return redirect('/login');
    }
}


