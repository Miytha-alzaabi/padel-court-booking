<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $request->validate([
            'username' => 'required|string',
            'password' => 'required|string',
        ]);

        // بيانات الدخول الخاصة بلوحة التحكم (يمكن تعديلها حسب الرغبة)
        $validUsername = 'admin';
        $validPassword = 'admin123';

        if ($request->username === $validUsername && $request->password === $validPassword) {
            return response()->json([
                'success' => true,
                'message' => 'تم تسجيل الدخول بنجاح',
                'token'   => 'admin-secret-token-padel-2026'
            ]);
        }

        return response()->json([
            'success' => false,
            'message' => 'اسم المستخدم أو كلمة المرور غير صحيحة!'
        ], 401);
    }
}