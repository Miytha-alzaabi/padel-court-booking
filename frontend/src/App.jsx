import React, { useState, useEffect } from 'react';
import axios from 'axios';

export default function App() {
  const [activeTab, setActiveTab] = useState('client'); 

  // --- حالات مصادقة لوحة التحكم ---
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [adminUsername, setAdminUsername] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // --- حالات التاريخ والشريط الأفقي ---
  const todayStr = new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [stripStartDate, setStripStartDate] = useState(todayStr); // بداية شريط الأيام المعروضة

  // --- حالات واجهة العميل والحجز ---
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [cart, setCart] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [customerPhone, setCustomerPhone] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');

  // --- حالات لوحة التحكم ---
  const [adminBookings, setAdminBookings] = useState([]);
  const [adminCourts, setAdminCourts] = useState([]);
  const [adminOffers, setAdminOffers] = useState([]);
  const [filterCourt, setFilterCourt] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPayment, setFilterPayment] = useState('');
  const [filterPhone, setFilterPhone] = useState('');

  const [newCourtName, setNewCourtName] = useState('');
  const [newCourtPrice, setNewCourtPrice] = useState('');
  const [offerMinHours, setOfferMinHours] = useState('');
  const [offerPricePerHour, setOfferPricePerHour] = useState('');

  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

  const showNotification = (msg, type = 'success') => {
    setToast({ show: true, message: msg, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 4500);
  };

  // --- منطق شريط الأيام التفاعلي ---

  // عند تغير التاريخ من التقويم العام
  const handleCalendarChange = (newDateStr) => {
    setSelectedDate(newDateStr);
    setStripStartDate(newDateStr); // إعادة إزاحة بداية الشريط إلى الشهر/اليوم المختار
  };

  // إزاحة الشريط للأمام أو الخلف (بأيام محددة)
  const shiftStrip = (daysCount) => {
    const current = new Date(stripStartDate);
    current.setDate(current.getDate() + daysCount);
    const newStripStart = current.toISOString().split('T')[0];
    
    // منع الرجوع لتواريخ سابقة عن تاريخ اليوم الحالي
    if (newStripStart < todayStr && daysCount < 0) {
      setStripStartDate(todayStr);
      setSelectedDate(todayStr);
      return;
    }

    setStripStartDate(newStripStart);
    setSelectedDate(newStripStart); // اختيار اليوم الأول تلقائياً في الشريحة الجديدة
  };

  // العودة السريعة لليوم الحالي
  const jumpToToday = () => {
    setSelectedDate(todayStr);
    setStripStartDate(todayStr);
  };

  // توليد 10 أيام بدءاً من stripStartDate
  const generateDateStrip = () => {
    const days = [];
    const baseDate = new Date(stripStartDate);
    for (let i = 0; i < 10; i++) {
      const d = new Date(baseDate);
      d.setDate(baseDate.getDate() + i);
      const iso = d.toISOString().split('T')[0];
      const dayName = d.toLocaleDateString('ar-OM', { weekday: 'short' });
      const dayNum = d.getDate();
      const monthName = d.toLocaleDateString('ar-OM', { month: 'short' });
      days.push({ iso, dayName, dayNum, monthName });
    }
    return days;
  };

  const dateStrip = generateDateStrip();

  // --- التأثيرات الجانبية والجلب ---

  useEffect(() => {
    if (activeTab === 'client') {
      fetchSlots(selectedDate);
    } else if (activeTab === 'admin' && isAdminLoggedIn) {
      fetchAdminData();
    }
  }, [selectedDate, activeTab, isAdminLoggedIn]);

  const fetchSlots = (date) => {
    setLoadingSlots(true);
    axios.get(`http://127.0.0.1:8000/api/available-slots?date=${date}`)
      .then(res => {
        setSlots(res.data.slots || []);
        setLoadingSlots(false);
      })
      .catch((err) => {
        const errorMsg = err.response?.data?.message || err.message || 'خطأ في الاتصال بالخادم';
        showNotification(`تنبيه: ${errorMsg}`, 'error');
        setLoadingSlots(false);
      });
  };

  const fetchAdminData = () => {
    axios.get('http://127.0.0.1:8000/api/admin/courts')
      .then(res => setAdminCourts(res.data.data || []));

    axios.get('http://127.0.0.1:8000/api/admin/bookings', {
      params: {
        court_id: filterCourt,
        date: filterDate,
        status: filterStatus,
        payment_method: filterPayment,
        customer_phone: filterPhone
      }
    }).then(res => setAdminBookings(res.data.data || []));

    axios.get('http://127.0.0.1:8000/api/admin/offers')
      .then(res => setAdminOffers(res.data.data || []));
  };

  useEffect(() => {
    if (activeTab === 'admin' && isAdminLoggedIn) {
      fetchAdminData();
    }
  }, [filterCourt, filterDate, filterStatus, filterPayment, filterPhone]);

  // --- المعالجات والأفعال ---

  const handleAdminLogin = (e) => {
    e.preventDefault();
    setLoginError('');
    axios.post('http://127.0.0.1:8000/api/admin/login', {
      username: adminUsername,
      password: adminPassword
    })
    .then(res => {
      if (res.data.success) {
        setIsAdminLoggedIn(true);
        showNotification('تم تسجيل الدخول بنجاح');
      }
    })
    .catch(err => {
      setLoginError(err.response?.data?.message || 'اسم المستخدم أو كلمة المرور غير صحيحة');
    });
  };

  const handleAdminLogout = () => {
    setIsAdminLoggedIn(false);
    setAdminUsername('');
    setAdminPassword('');
    showNotification('تم تسجيل الخروج');
  };

  const toggleSlotSelection = (slot) => {
    const itemKey = `${selectedDate}_${slot.start_time}`;
    const exists = cart.find(item => item.key === itemKey);

    if (exists) {
      setCart(cart.filter(item => item.key !== itemKey));
    } else {
      setCart([...cart, {
        key: itemKey,
        date: selectedDate,
        start_time: slot.start_time,
        end_time: slot.end_time,
        display: `${selectedDate} | ${slot.start_time} - ${slot.end_time}`
      }]);
    }
  };

  const handleCheckout = (e) => {
    e.preventDefault();
    const phoneRegex = /^(?:\+968)?[79]\d{7}$/;
    const cleanPhone = customerPhone.trim();

    if (!cleanPhone) {
      showNotification('رقم الهاتف إجباري لإتمام الحجز!', 'error');
      return;
    }

    if (!phoneRegex.test(cleanPhone)) {
      showNotification('صيغة رقم الهاتف غير صحيحة! يجب أن يبدأ بـ 9 أو 7 (مثال: 91234567)', 'error');
      return;
    }

    const payload = {
      customer_phone: cleanPhone,
      customer_name: customerName || null,
      customer_email: customerEmail || null,
      payment_method: paymentMethod,
      items: cart.map(item => ({
        date: item.date,
        start_time: item.start_time,
        end_time: item.end_time
      }))
    };

    axios.post('http://127.0.0.1:8000/api/bookings', payload)
      .then(res => {
        if (paymentMethod === 'online' && res.data.payment_url) {
          showNotification('جاري توجيهك لبوابة الدفع الإلكتروني...', 'success');
          setTimeout(() => {
            window.location.href = res.data.payment_url;
          }, 1200);
        } else {
          showNotification('🎉 ' + res.data.message, 'success');
          setCart([]);
          setIsModalOpen(false);
          setCustomerPhone('');
          setCustomerName('');
          setCustomerEmail('');
          fetchSlots(selectedDate);
        }
      })
      .catch(err => {
        const errorMsg = err.response?.data?.message || 'حدث خطأ أثناء معالجة الحجز.';
        showNotification(errorMsg, 'error');
      });
  };

  const handleAddCourt = (e) => {
    e.preventDefault();
    if (!newCourtName || !newCourtPrice) return;
    axios.post('http://127.0.0.1:8000/api/admin/courts', {
      name: newCourtName,
      price_per_hour: newCourtPrice
    }).then(() => {
      showNotification('تم إضافة الملعب بنجاح!');
      setNewCourtName('');
      setNewCourtPrice('');
      fetchAdminData();
    });
  };

  const handleAddOffer = (e) => {
    e.preventDefault();
    if (!offerMinHours || !offerPricePerHour) return;
    axios.post('http://127.0.0.1:8000/api/admin/offers', {
      min_hours: offerMinHours,
      price_per_hour: offerPricePerHour
    }).then(() => {
      showNotification('تم حفظ العرض بنجاح!');
      setOfferMinHours('');
      setOfferPricePerHour('');
      fetchAdminData();
    });
  };

  return (
    <div className="app-shell">
      {toast.show && <div className={`toast-banner ${toast.type}`}>{toast.message}</div>}

      {/* الهيدر العلوي الرياضي */}
      <header className="sport-header">
        <div className="header-inner">
          <div className="brand-group">
            <div className="padel-logo-icon">🎾</div>
            <div>
              <h1 className="app-title">PADEL COURTS</h1>
              <p className="app-subtitle">منصة حجز ملاعب البادل</p>
            </div>
          </div>
          
          <nav className="tab-pill-nav">
            <button 
              className={`nav-pill ${activeTab === 'client' ? 'active' : ''}`}
              onClick={() => setActiveTab('client')}
            >
              حجز ملعب
            </button>
            <button 
              className={`nav-pill ${activeTab === 'admin' ? 'active' : ''}`}
              onClick={() => setActiveTab('admin')}
            >
              الإدارة {isAdminLoggedIn && '🔒'}
            </button>
          </nav>
        </div>
      </header>

      <main className="main-wrapper">
        {/* ================= 1. واجهة العميل ================= */}
        {activeTab === 'client' && (
          <div className="client-container">
            
            {/* الهيرو بنر الرياضي */}
            <div className="hero-card">
              <div className="hero-content">
                <span className="hero-badge">أفضل الملاعب في السلطنة</span>
                <h2>اختر موعدك واستمتع بالمباراة</h2>
                <p>احجز ساعتك بسهولة وسرعة مع توزيع آلي للملاعب المتاحة</p>
              </div>
            </div>

            {/* شريط الأيام الأفقي التفاعلي المطور */}
            <section className="date-strip-section">
              <div className="section-title-row">
                <div className="title-with-actions">
                  <h3>اختر تاريخ الحجز</h3>
                  {selectedDate !== todayStr && (
                    <button className="btn-today-quick" onClick={jumpToToday}>
                      📍 اليوم
                    </button>
                  )}
                </div>

                <div className="custom-date-picker">
                  <span className="picker-label">تاريخ آخر:</span>
                  <input 
                    type="date" 
                    value={selectedDate} 
                    min={todayStr}
                    onChange={(e) => handleCalendarChange(e.target.value)}
                    className="date-input-field"
                  />
                </div>
              </div>

              {/* شريط الأيام مع أسهم التنقل الأسبوعية */}
              <div className="date-strip-wrapper">
                <button 
                  className="strip-nav-btn" 
                  onClick={() => shiftStrip(-7)}
                  disabled={stripStartDate <= todayStr}
                  title="الأسبوع السابق"
                >
                  ❯
                </button>

                <div className="date-pills-scroll">
                  {dateStrip.map(day => {
                    const isSelected = selectedDate === day.iso;
                    return (
                      <button
                        key={day.iso}
                        className={`date-pill-card ${isSelected ? 'active' : ''}`}
                        onClick={() => setSelectedDate(day.iso)}
                      >
                        <span className="pill-day-name">{day.dayName}</span>
                        <span className="pill-day-num">{day.dayNum}</span>
                        <span className="pill-month-name">{day.monthName}</span>
                      </button>
                    );
                  })}
                </div>

                <button 
                  className="strip-nav-btn" 
                  onClick={() => shiftStrip(7)}
                  title="الأسبوع التالي"
                >
                  ❮
                </button>
              </div>
            </section>

            {/* شبكة الأوقات المتاحة */}
            <section className="slots-wrapper">
              <div className="section-title-row">
                <h3>الأوقات المتاحة ليوم <span className="highlight-date-text">{selectedDate}</span></h3>
                <span className="legend-hint">🟢 متاح | 🔴 انتهى / محجوز</span>
              </div>

              {loadingSlots ? (
                <div className="loading-card">جاري جلب الساعات المتاحة...</div>
              ) : (
                <div className="slots-grid-modern">
                  {slots.map((slot, index) => {
                    const itemKey = `${selectedDate}_${slot.start_time}`;
                    const isSelected = cart.some(i => i.key === itemKey);

                    return (
                      <button 
                        key={index} 
                        disabled={!slot.available}
                        onClick={() => toggleSlotSelection(slot)}
                        className={`modern-slot-card ${!slot.available ? 'disabled' : ''} ${isSelected ? 'selected' : ''}`}
                      >
                        <div className="slot-time-text">{slot.start_time}</div>
                        <div className="slot-subtext">
                          {slot.available 
                            ? `متاح (${slot.remaining_courts} ملاعب)` 
                            : (slot.status_label || 'غير متاح')}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* الشريط السفلي لإتمام الحجز */}
            {cart.length > 0 && (
              <div className="floating-bottom-bar">
                <div className="bottom-bar-info">
                  <span className="cart-count-badge">{cart.length}</span>
                  <div>
                    <div className="bottom-bar-title">ساعات مختارة للحجز</div>
                    <div className="bottom-bar-subtitle">اضغط للمتابعة وإدخال التفاصيل</div>
                  </div>
                </div>
                <button className="btn-confirm-action" onClick={() => setIsModalOpen(true)}>
                  متابعة الحجز ←
                </button>
              </div>
            )}
          </div>
        )}

        {/* ================= 2. لوحة التحكم ================= */}
        {activeTab === 'admin' && (
          <div className="admin-container">
            {!isAdminLoggedIn ? (
              <div className="login-box-wrapper">
                <div className="login-card">
                  <div className="login-avatar-icon">🔒</div>
                  <h2>لوحة إدارة النظام</h2>
                  <p>قم بتسجيل الدخول للتحكم بالحجوزات والملاعب</p>

                  {loginError && <div className="error-alert">{loginError}</div>}

                  <form onSubmit={handleAdminLogin} className="form-layout">
                    <div className="field-group">
                      <label>اسم المستخدم</label>
                      <input 
                        type="text" 
                        placeholder="أدخل اسم المستخدم" 
                        value={adminUsername} 
                        onChange={e => setAdminUsername(e.target.value)} 
                        required 
                        className="form-control" 
                      />
                    </div>
                    <div className="field-group">
                      <label>كلمة المرور</label>
                      <input 
                        type="password" 
                        placeholder="أدخل كلمة المرور" 
                        value={adminPassword} 
                        onChange={e => setAdminPassword(e.target.value)} 
                        required 
                        className="form-control" 
                      />
                    </div>
                    <button type="submit" className="btn-primary-action">تسجيل الدخول</button>
                  </form>
                </div>
              </div>
            ) : (
              <div className="admin-dashboard">
                <div className="dashboard-topbar">
                  <h2>لوحة التحكم المتقدمة</h2>
                  <button onClick={handleAdminLogout} className="btn-danger-action">تسجيل الخروج</button>
                </div>

                <div className="admin-grid-forms">
                  <div className="dashboard-card">
                    <h3>➕ إضافة ملعب جديد</h3>
                    <form onSubmit={handleAddCourt} className="form-layout">
                      <div className="field-group">
                        <label>اسم الملعب</label>
                        <input type="text" placeholder="مثال: ملعب VIP" value={newCourtName} onChange={e => setNewCourtName(e.target.value)} required className="form-control" />
                      </div>
                      <div className="field-group">
                        <label>سعر الساعة (ر.ع)</label>
                        <input type="number" step="0.5" placeholder="15" value={newCourtPrice} onChange={e => setNewCourtPrice(e.target.value)} required className="form-control" />
                      </div>
                      <button type="submit" className="btn-primary-action">إضافة</button>
                    </form>
                  </div>

                  <div className="dashboard-card">
                    <h3>🏷️ إضافة عرض خصم</h3>
                    <form onSubmit={handleAddOffer} className="form-layout">
                      <div className="field-group">
                        <label>الحد الأدنى للساعات</label>
                        <input type="number" placeholder="2" value={offerMinHours} onChange={e => setOfferMinHours(e.target.value)} required className="form-control" />
                      </div>
                      <div className="field-group">
                        <label>سعر الساعة المخفض (ر.ع)</label>
                        <input type="number" step="0.5" placeholder="8" value={offerPricePerHour} onChange={e => setOfferPricePerHour(e.target.value)} required className="form-control" />
                      </div>
                      <button type="submit" className="btn-primary-action">حفظ العرض</button>
                    </form>
                  </div>
                </div>

                <div className="dashboard-card table-card">
                  <h3>🏟️ قائمة الملاعب ({adminCourts.length})</h3>
                  <div className="table-responsive">
                    <table className="modern-table">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>اسم الملعب</th>
                          <th>السعر الأساسي</th>
                          <th>الحالة</th>
                        </tr>
                      </thead>
                      <tbody>
                        {adminCourts.map(c => (
                          <tr key={c.id}>
                            <td>#{c.id}</td>
                            <td>{c.name}</td>
                            <td>{c.price_per_hour} ر.ع</td>
                            <td>
                              <span className={`status-badge ${c.is_active ? 'active' : ''}`}>
                                {c.is_active ? 'متاح' : 'مغلق'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="dashboard-card table-card">
                  <h3>📋 سجل الحجوزات</h3>
                  
                  <div className="filter-grid">
                    <input type="text" placeholder="بحث برقم الهاتف..." value={filterPhone} onChange={e => setFilterPhone(e.target.value)} className="form-control" />
                    <input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)} className="form-control" />
                    <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="form-control">
                      <option value="">جميع الحالات</option>
                      <option value="confirmed">مؤكد</option>
                      <option value="cancelled">ملغي</option>
                    </select>
                    <select value={filterPayment} onChange={e => setFilterPayment(e.target.value)} className="form-control">
                      <option value="">طريقة الدفع</option>
                      <option value="cash">عند الوصول</option>
                      <option value="online">إلكتروني</option>
                    </select>
                  </div>

                  <div className="table-responsive">
                    <table className="modern-table">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>الملعب</th>
                          <th>اسم العميل</th>
                          <th>الهاتف</th>
                          <th>التاريخ والوقت</th>
                          <th>المبلغ</th>
                          <th>الدفع</th>
                        </tr>
                      </thead>
                      <tbody>
                        {adminBookings.length === 0 ? (
                          <tr><td colSpan="7" style={{ textAlign: 'center', padding: '20px' }}>لا توجد نتائج مطابقة.</td></tr>
                        ) : (
                          adminBookings.map(b => (
                            <tr key={b.id}>
                              <td>#{b.id}</td>
                              <td>{b.court?.name || `ملعب ${b.court_id}`}</td>
                              <td>{b.customer_name || 'غير محدد'}</td>
                              <td>{b.customer_phone}</td>
                              <td>{b.booking_date} ({b.start_time} - {b.end_time})</td>
                              <td>{b.total_price} ر.ع</td>
                              <td>{b.payment_method === 'online' ? '💳 ثواني' : '💵 كاش'}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* ================= 3. النافذة المنبثقة لإتمام الحجز ================= */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-box">
            <div className="modal-top">
              <h3>تأكيد الحجز وتعبئة البيانات</h3>
              <button className="modal-close" onClick={() => setIsModalOpen(false)}>×</button>
            </div>

            <form onSubmit={handleCheckout} className="modal-form">
              <div className="field-group">
                <label>رقم الهاتف <span className="req">*</span></label>
                <input 
                  type="tel" 
                  placeholder="مثال: 91234567" 
                  value={customerPhone} 
                  onChange={e => setCustomerPhone(e.target.value)}
                  required 
                  className="form-control"
                />
                <small className="hint-text">رقم عماني (تبدأ بـ 9 أو 7)</small>
              </div>

              <div className="field-group">
                <label>الاسم الكامل <span className="opt">(اختياري)</span></label>
                <input 
                  type="text" 
                  placeholder="أدخل الاسم" 
                  value={customerName} 
                  onChange={e => setCustomerName(e.target.value)} 
                  className="form-control"
                />
              </div>

              <div className="field-group">
                <label>البريد الإلكتروني <span className="opt">(اختياري)</span></label>
                <input 
                  type="email" 
                  placeholder="name@example.com" 
                  value={customerEmail} 
                  onChange={e => setCustomerEmail(e.target.value)} 
                  className="form-control"
                />
              </div>

              <div className="field-group">
                <label>طريقة الدفع</label>
                <select 
                  value={paymentMethod} 
                  onChange={e => setPaymentMethod(e.target.value)}
                  className="form-control"
                >
                  <option value="cash">💵 الدفع عند الوصول (نقداً)</option>
                  <option value="online">💳 دفع إلكتروني (بوابة ثواني)</option>
                </select>
              </div>

              <div className="cart-summary-box">
                <h4>ملخص الأوقات المحجوزة:</h4>
                <ul className="mini-cart-list">
                  {cart.map(item => (
                    <li key={item.key}>{item.display}</li>
                  ))}
                </ul>
              </div>

              <button type="submit" className="btn-primary-action large">
                تأكيد الحجز النهائي
              </button>
            </form>
          </div>
        </div>
      )}

      {/* تنسيقات CSS الرياضية والحديثة بالكامل */}
      <style>{`
        #root { width: 100% !important; margin: 0 !important; padding: 0 !important; }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { 
          background-color: #0b1329; 
          font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; 
          direction: rtl; 
          color: #f1f5f9; 
          min-height: 100vh;
        }

        .app-shell { width: 100%; min-height: 100vh; display: flex; flex-direction: column; }

        /* الهيدر العلوي */
        .sport-header { 
          background: #111c38; 
          border-bottom: 1px solid #1e2d54; 
          padding: 16px 24px; 
          position: sticky;
          top: 0;
          z-index: 100;
        }
        .header-inner { 
          max-width: 1200px; 
          margin: 0 auto; 
          display: flex; 
          justify-content: space-between; 
          align-items: center; 
        }
        .brand-group { display: flex; align-items: center; gap: 12px; }
        .padel-logo-icon { 
          font-size: 28px; 
          background: #84cc16; 
          width: 44px; 
          height: 44px; 
          display: flex; 
          align-items: center; 
          justify-content: center; 
          border-radius: 12px; 
          box-shadow: 0 0 15px rgba(132, 204, 22, 0.4);
        }
        .app-title { font-size: 20px; font-weight: 800; letter-spacing: 1px; color: #ffffff; }
        .app-subtitle { font-size: 12px; color: #94a3b8; }

        .tab-pill-nav { display: flex; gap: 6px; background: #0b1329; padding: 4px; border-radius: 30px; border: 1px solid #1e2d54; }
        .nav-pill { background: transparent; color: #94a3b8; border: none; padding: 8px 18px; border-radius: 20px; cursor: pointer; font-weight: 700; font-size: 14px; transition: 0.2s; }
        .nav-pill.active { background: #84cc16; color: #0f172a; box-shadow: 0 0 12px rgba(132, 204, 22, 0.4); }

        .main-wrapper { max-width: 1200px; width: 100%; margin: 0 auto; padding: 24px 16px 100px; flex: 1; }

        /* الهيرو بنر */
        .hero-card { 
          background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); 
          border: 1px solid #334155; 
          border-radius: 20px; 
          padding: 32px; 
          margin-bottom: 28px; 
          position: relative; 
          overflow: hidden; 
          box-shadow: 0 10px 30px rgba(0,0,0,0.3);
        }
        .hero-badge { background: rgba(132, 204, 22, 0.15); color: #84cc16; border: 1px solid rgba(132, 204, 22, 0.3); font-size: 12px; font-weight: bold; padding: 4px 12px; border-radius: 20px; display: inline-block; margin-bottom: 12px; }
        .hero-content h2 { font-size: 26px; font-weight: 800; color: #fff; margin-bottom: 8px; }
        .hero-content p { color: #94a3b8; font-size: 15px; }

        /* شريط الأيام الأفقي والتنقل */
        .date-strip-section { margin-bottom: 32px; }
        .section-title-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; flex-wrap: wrap; gap: 10px; }
        .section-title-row h3 { font-size: 18px; color: #f8fafc; font-weight: 700; }
        .highlight-date-text { color: #84cc16; }
        .legend-hint { font-size: 12px; color: #94a3b8; }

        .title-with-actions { display: flex; align-items: center; gap: 12px; }
        .btn-today-quick {
          background: rgba(132, 204, 22, 0.15);
          border: 1px solid #84cc16;
          color: #84cc16;
          padding: 4px 10px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: bold;
          cursor: pointer;
          transition: 0.2s;
        }
        .btn-today-quick:hover { background: #84cc16; color: #0f172a; }

        .custom-date-picker { display: flex; align-items: center; gap: 8px; background: #111c38; padding: 6px 12px; border-radius: 10px; border: 1px solid #1e2d54; }
        .picker-label { font-size: 12px; color: #94a3b8; }
        .date-input-field { background: transparent; border: none; color: #84cc16; font-size: 14px; outline: none; font-weight: bold; cursor: pointer; }

        .date-strip-wrapper {
          display: flex;
          align-items: center;
          gap: 8px;
          position: relative;
        }

        .strip-nav-btn {
          background: #111c38;
          border: 1px solid #1e2d54;
          color: #84cc16;
          width: 36px;
          height: 36px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 16px;
          font-weight: bold;
          cursor: pointer;
          transition: 0.2s;
          flex-shrink: 0;
        }
        .strip-nav-btn:hover:not(:disabled) {
          background: #84cc16;
          color: #0f172a;
          box-shadow: 0 0 10px rgba(132, 204, 22, 0.4);
        }
        .strip-nav-btn:disabled {
          opacity: 0.3;
          cursor: not-allowed;
          border-color: #162038;
          color: #475569;
        }

        .date-pills-scroll {
          display: flex;
          gap: 10px;
          overflow-x: auto;
          padding: 4px 0 8px 0;
          scrollbar-width: none;
          scroll-behavior: smooth;
          width: 100%;
        }
        .date-pills-scroll::-webkit-scrollbar { display: none; }

        .date-pill-card { 
          min-width: 80px; 
          background: #111c38; 
          border: 1px solid #1e2d54; 
          border-radius: 16px; 
          padding: 12px; 
          display: flex; 
          flex-direction: column; 
          align-items: center; 
          cursor: pointer; 
          transition: all 0.2s; 
          color: #94a3b8; 
          flex-shrink: 0;
        }
        .date-pill-card:hover { border-color: #84cc16; color: #fff; }
        .date-pill-card.active { 
          background: #84cc16; 
          border-color: #84cc16; 
          color: #0f172a; 
          font-weight: bold; 
          box-shadow: 0 6px 16px rgba(132, 204, 22, 0.35); 
          transform: translateY(-2px); 
        }
        .pill-day-name { font-size: 12px; text-transform: uppercase; margin-bottom: 4px; }
        .pill-day-num { font-size: 20px; font-weight: 800; }
        .pill-month-name { font-size: 11px; opacity: 0.8; }

        /* شبكة كروت الأوقات */
        .slots-grid-modern { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 12px; }
        .modern-slot-card { 
          background: #111c38; 
          border: 1px solid #1e2d54; 
          border-radius: 14px; 
          padding: 16px 10px; 
          text-align: center; 
          cursor: pointer; 
          transition: all 0.2s; 
          color: #f1f5f9; 
        }
        .modern-slot-card:hover:not(:disabled) { border-color: #84cc16; background: #162447; transform: translateY(-2px); }
        .modern-slot-card.selected { 
          background: #84cc16; 
          border-color: #84cc16; 
          color: #0f172a; 
          box-shadow: 0 0 15px rgba(132, 204, 22, 0.4); 
        }
        .modern-slot-card.disabled { 
          background: #0d1527; 
          border-color: #162038; 
          color: #475569; 
          cursor: not-allowed; 
          opacity: 0.6; 
        }
        .slot-time-text { font-size: 16px; font-weight: 700; margin-bottom: 4px; }
        .slot-subtext { font-size: 11px; opacity: 0.85; }

        /* الشريط السفلي العائم */
        .floating-bottom-bar { 
          position: fixed; 
          bottom: 24px; 
          left: 50%; 
          transform: translateX(-50%); 
          width: calc(100% - 32px); 
          max-width: 600px; 
          background: #1e293b; 
          border: 1px solid #84cc16; 
          padding: 12px 20px; 
          border-radius: 50px; 
          display: flex; 
          justify-content: space-between; 
          align-items: center; 
          box-shadow: 0 10px 30px rgba(0,0,0,0.5); 
          z-index: 900; 
        }
        .bottom-bar-info { display: flex; align-items: center; gap: 12px; }
        .cart-count-badge { background: #84cc16; color: #0f172a; font-weight: 800; border-radius: 50%; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; }
        .bottom-bar-title { font-weight: bold; font-size: 14px; color: #fff; }
        .bottom-bar-subtitle { font-size: 11px; color: #94a3b8; }
        .btn-confirm-action { background: #84cc16; color: #0f172a; border: none; padding: 10px 22px; border-radius: 30px; font-weight: bold; font-size: 14px; cursor: pointer; transition: 0.2s; }
        .btn-confirm-action:hover { background: #9ef01a; box-shadow: 0 0 12px rgba(132, 204, 22, 0.5); }

        /* العناصر العامة والحقول */
        .form-layout { display: flex; flex-direction: column; gap: 14px; }
        .field-group { display: flex; flex-direction: column; gap: 6px; text-align: right; }
        .field-group label { font-size: 13px; font-weight: 600; color: #cbd5e1; }
        .form-control { background: #0b1329; border: 1px solid #1e2d54; padding: 12px 14px; border-radius: 10px; color: #fff; font-size: 14px; outline: none; }
        .form-control:focus { border-color: #84cc16; }
        .req { color: #ef4444; }
        .opt { color: #64748b; font-size: 11px; }
        .hint-text { font-size: 11px; color: #64748b; }

        .btn-primary-action { background: #84cc16; color: #0f172a; border: none; padding: 12px; border-radius: 10px; font-weight: bold; cursor: pointer; font-size: 15px; }
        .btn-primary-action.large { padding: 14px; font-size: 16px; width: 100%; margin-top: 10px; }
        .btn-danger-action { background: #ef4444; color: #fff; border: none; padding: 8px 16px; border-radius: 8px; font-weight: bold; cursor: pointer; }

        /* النافذة المنبثقة */
        .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.75); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 16px; }
        .modal-box { background: #111c38; border: 1px solid #1e2d54; border-radius: 20px; width: 100%; max-width: 480px; overflow: hidden; box-shadow: 0 20px 40px rgba(0,0,0,0.6); }
        .modal-top { background: #162447; padding: 18px 24px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #1e2d54; }
        .modal-close { background: none; border: none; color: #94a3b8; font-size: 24px; cursor: pointer; }
        .modal-form { padding: 24px; }
        .cart-summary-box { background: #0b1329; border: 1px solid #1e2d54; border-radius: 10px; padding: 12px; margin: 16px 0; }
        .cart-summary-box h4 { font-size: 13px; color: #84cc16; margin-bottom: 6px; }
        .mini-cart-list { list-style: none; font-size: 12px; color: #cbd5e1; }
        .mini-cart-list li { margin-bottom: 4px; }

        /* لوحة التحكم */
        .login-box-wrapper { display: flex; justify-content: center; padding: 40px 0; }
        .login-card { background: #111c38; border: 1px solid #1e2d54; padding: 32px; border-radius: 20px; width: 100%; max-width: 400px; text-align: center; }
        .login-avatar-icon { font-size: 40px; margin-bottom: 12px; }
        .error-alert { background: rgba(239, 68, 68, 0.2); border: 1px solid #ef4444; color: #fca5a5; padding: 10px; border-radius: 8px; font-size: 12px; margin-bottom: 12px; }

        .dashboard-topbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
        .admin-grid-forms { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 24px; }
        .dashboard-card { background: #111c38; border: 1px solid #1e2d54; border-radius: 16px; padding: 20px; margin-bottom: 20px; }
        .dashboard-card h3 { font-size: 16px; color: #fff; margin-bottom: 16px; }

        .modern-table { width: 100%; border-collapse: collapse; font-size: 13px; text-align: right; }
        .modern-table th, .modern-table td { padding: 12px 14px; border-bottom: 1px solid #1e2d54; }
        .modern-table th { background: #162447; color: #84cc16; font-weight: 700; }
        .filter-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; margin-bottom: 16px; }
        .status-badge { padding: 3px 8px; border-radius: 12px; font-size: 11px; background: rgba(239,68,68,0.2); color: #fca5a5; }
        .status-badge.active { background: rgba(132,204,22,0.2); color: #84cc16; }

        .toast-banner { position: fixed; top: 20px; left: 50%; transform: translateX(-50%); z-index: 10000; padding: 12px 24px; border-radius: 30px; font-weight: bold; color: #0f172a; font-size: 14px; box-shadow: 0 10px 25px rgba(0,0,0,0.5); }
        .toast-banner.success { background: #84cc16; }
        .toast-banner.error { background: #ef4444; color: #fff; }

        @media (max-width: 768px) {
          .admin-grid-forms { grid-template-columns: 1fr; }
          .header-inner { flex-direction: column; gap: 12px; }
        }
      `}</style>
    </div>
  );
}