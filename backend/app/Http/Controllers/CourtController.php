<?php

namespace App\Http\Controllers;

use App\Models\Court;
use App\Models\Offer;
use Illuminate\Http\Request;

class CourtController extends Controller
{
    // جلب جميع الملاعب للوحة التحكم
    public function adminCourts()
    {
        return response()->json(['success' => true, 'data' => Court::all()]);
    }

    // إضافة ملعب جديد
    public function storeCourt(Request $request)
    {
        $request->validate([
            'name' => 'required|string',
            'price_per_hour' => 'required|numeric'
        ]);

        $court = Court::create([
            'name' => $request->name,
            'price_per_hour' => $request->price_per_hour,
            'is_active' => true
        ]);

        return response()->json(['success' => true, 'data' => $court]);
    }

    // جلب العروض
    public function getOffers()
    {
        return response()->json(['success' => true, 'data' => Offer::all()]);
    }

    // إضافة عرض جديد
    public function storeOffer(Request $request)
    {
        $request->validate([
            'min_hours' => 'required|integer',
            'price_per_hour' => 'required|numeric'
        ]);

        $offer = Offer::create([
            'min_hours' => $request->min_hours,
            'price_per_hour' => $request->price_per_hour
        ]);

        return response()->json(['success' => true, 'data' => $offer]);
    }
}
