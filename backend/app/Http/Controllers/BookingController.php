<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Court;
use App\Models\Booking;
use App\Models\Offer;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class BookingController extends Controller
{
    /**
     * 1. استعلام الأوقات المتاحة مع منع أوقات اليوم الماضي وتحديد توقيت سلطنة عمان
     */
    public function availableSlots(Request $request)
    {
        $timezone = 'Asia/Muscat';
        $date = $request->query('date', Carbon::today($timezone)->toDateString());
        $activeCourtsCount = Court::where('is_active', true)->count();
        $now = Carbon::now($timezone);

        $slots = [];

        // ساعات العمل من 08:00 صباحاً حتى 24:00 (منتصف الليل)
        for ($hour = 8; $hour < 24; $hour++) {
            $startTime = sprintf('%02d:00', $hour);
            $nextHour = $hour + 1;
            $endTime = sprintf('%02d:00', $nextHour == 24 ? 0 : $nextHour);
            if ($nextHour == 24) {
                $endTime = '00:00';
            }

            // إنشاء تاريخ ووقت الفترة الزمنية
            $slotDateTime = Carbon::createFromFormat('Y-m-d H:i', "$date $startTime", $timezone);

            // فحص ما إذا كانت الفترة قد انتهت بالنسبة للوقت الحالي
            $isPast = $slotDateTime->isPast();

            // حساب عدد الحجوزات القائمة في هذا التوقيت
            $bookedCount = Booking::where('booking_date', $date)
                ->where('start_time', $startTime)
                ->where('status', '!=', 'cancelled')
                ->count();

            $remainingCourts = $activeCourtsCount - $bookedCount;
            
            // تكون الفترة متاحة فقط إذا لم تكن قد مضت وبقي ملعب واحد على الأقل
            $isAvailable = !$isPast && ($remainingCourts > 0);

            // نص الحالة للعرض في الواجهة
            $statusLabel = 'متاح';
            if ($isPast) {
                $statusLabel = 'وقت انتهى';
            } elseif ($remainingCourts <= 0) {
                $statusLabel = 'محجوز بالكامل';
            }

            $slots[] = [
                'start_time'       => $startTime,
                'end_time'         => $endTime,
                'available'        => $isAvailable,
                'remaining_courts' => $isPast ? 0 : max(0, $remainingCourts),
                'status_label'     => $statusLabel
            ];
        }

        return response()->json([
            'date'  => $date,
            'slots' => $slots
        ]);
    }

    /**
     * 2. إنشاء وتأكيد الحجز مع التحقق الصارم ومنع الأوقات المنتهية
     */
    public function store(Request $request)
    {
        $request->validate([
            'customer_phone'     => ['required', 'string', 'regex:/^(?:\+968)?[79]\d{7}$/'],
            'customer_name'      => 'nullable|string|max:255',
            'customer_email'     => 'nullable|email|max:255',
            'payment_method'     => 'required|in:cash,online',
            'items'              => 'required|array|min:1',
            'items.*.date'       => 'required|date_format:Y-m-d',
            'items.*.start_time' => 'required',
            'items.*.end_time'   => 'required',
        ]);

        $timezone = 'Asia/Muscat';
        $items = $request->items;
        $totalHours = count($items);

        // تحقق أمني: حظر أي عملية حجز إذا احتوت على توقيت انتهى مقارنة بالوقت الحالي
        foreach ($items as $item) {
            $slotDateTime = Carbon::createFromFormat('Y-m-d H:i', "{$item['date']} {$item['start_time']}", $timezone);
            if ($slotDateTime->isPast()) {
                return response()->json([
                    'message' => "عذراً، التوقيت ({$item['start_time']}) بتاريخ {$item['date']} قد انتهى بالفعل ولا يمكن حجزه."
                ], 422);
            }
        }

        // حساب السعر بناءً على أفضل عرض متوفر لعدد الساعات
        $bestOffer = Offer::where('min_hours', '<=', $totalHours)
            ->orderBy('min_hours', 'desc')
            ->first();

        $pricePerHour = $bestOffer ? $bestOffer->price_per_hour : 15.00;
        $totalPricePerSlot = $pricePerHour;

        DB::beginTransaction();
        try {
            $createdBookings = [];

            foreach ($items as $item) {
                // جلب الملاعب المحجوزة مسبقاً في نفس الوقت
                $bookedCourtIds = Booking::where('booking_date', $item['date'])
                    ->where('start_time', $item['start_time'])
                    ->where('status', '!=', 'cancelled')
                    ->pluck('court_id');

                // تخصيص ملعب متاح عشوائياً
                $availableCourt = Court::where('is_active', true)
                    ->whereNotIn('id', $bookedCourtIds)
                    ->inRandomOrder()
                    ->first();

                if (!$availableCourt) {
                    DB::rollBack();
                    return response()->json([
                        'message' => "عذراً، الوقت ({$item['start_time']}) اكتملت حجوزاته للتو."
                    ], 422);
                }

                $booking = Booking::create([
                    'court_id'       => $availableCourt->id,
                    'customer_name'  => $request->customer_name,
                    'customer_phone' => $request->customer_phone,
                    'customer_email' => $request->customer_email,
                    'booking_date'   => $item['date'],
                    'start_time'     => $item['start_time'],
                    'end_time'       => $item['end_time'],
                    'total_price'    => $totalPricePerSlot,
                    'payment_method' => $request->payment_method,
                    'status'         => 'confirmed',
                ]);

                $createdBookings[] = $booking;
            }

            $paymentUrl = null;
            if ($request->payment_method === 'online') {
                $paymentUrl = "https://checkout.thawani.om/pay/demo-session-" . time();
            }

            DB::commit();

            return response()->json([
                'success'     => true,
                'message'     => 'تم تأكيد الحجز بنجاح!',
                'bookings'    => $createdBookings,
                'payment_url' => $paymentUrl
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'message' => 'حدث خطأ أثناء معالجة الحجز: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * 3. جلب الملاعب للإدارة
     */
    public function adminCourts()
    {
        return response()->json(['data' => Court::all()]);
    }

    /**
     * 4. إضافة ملعب جديد
     */
    public function storeCourt(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'price_per_hour' => 'required|numeric|min:0',
        ]);

        $court = Court::create([
            'name' => $request->name,
            'price_per_hour' => $request->price_per_hour,
            'is_active' => true,
        ]);

        return response()->json(['success' => true, 'data' => $court]);
    }

    /**
     * 5. جلب الحجوزات مع الفلترة
     */
    public function adminBookings(Request $request)
    {
        $query = Booking::with('court');

        if ($request->filled('court_id')) {
            $query->where('court_id', $request->court_id);
        }
        if ($request->filled('date')) {
            $query->where('booking_date', $request->date);
        }
        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }
        if ($request->filled('payment_method')) {
            $query->where('payment_method', $request->payment_method);
        }
        if ($request->filled('customer_phone')) {
            $query->where('customer_phone', 'like', '%' . $request->customer_phone . '%');
        }

        return response()->json(['data' => $query->orderBy('created_at', 'desc')->get()]);
    }

    /**
     * 6. جلب العروض
     */
    public function adminOffers()
    {
        return response()->json(['data' => Offer::orderBy('min_hours', 'asc')->get()]);
    }

    /**
     * 7. إضافة عرض جديد
     */
    public function storeOffer(Request $request)
    {
        $request->validate([
            'min_hours' => 'required|integer|min:1',
            'price_per_hour' => 'required|numeric|min:0',
        ]);

        $offer = Offer::create([
            'min_hours' => $request->min_hours,
            'price_per_hour' => $request->price_per_hour,
        ]);

        return response()->json(['success' => true, 'data' => $offer]);
    }

    /**
     * 8. تسجيل دخول الإدارة
     */
    public function adminLogin(Request $request)
    {
        if ($request->username === 'admin' && $password = $request->password === 'admin123') {
            return response()->json(['success' => true, 'message' => 'تم تسجيل الدخول بنجاح']);
        }

        return response()->json(['success' => false, 'message' => 'اسم المستخدم أو كلمة المرور غير صحيحة'], 401);
    }
}