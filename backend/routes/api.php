<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\BookingController;

// مسارات العميل
Route::get('/available-slots', [BookingController::class, 'availableSlots']);
Route::post('/bookings', [BookingController::class, 'store']);

// مسارات لوحة التحكم
Route::get('/admin/courts', [BookingController::class, 'adminCourts']);
Route::post('/admin/courts', [BookingController::class, 'storeCourt']);
Route::get('/admin/bookings', [BookingController::class, 'adminBookings']);
Route::get('/admin/offers', [BookingController::class, 'adminOffers']);
Route::post('/admin/offers', [BookingController::class, 'storeOffer']);
Route::post('/admin/login', [BookingController::class, 'adminLogin']);