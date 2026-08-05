# 🎾 Padel Court Booking System

A comprehensive web application for booking and managing padel courts. It offers an intuitive interface for clients to select available slots and confirm bookings, alongside a robust admin panel to oversee operations.

---

## 🛠️ Tech Stack

* **Frontend:** React.js / Vite / JavaScript (ES6+) / HTML5 / CSS3
* **Backend:** Laravel (PHP) / RESTful APIs
* **Database:** MySQL / SQLite
* **Package Managers:** npm & Composer

---

## 🚀 Installation & Setup

### 1️⃣ Backend Setup (Laravel)
```bash
# Navigate to the backend directory
cd backend

# Install PHP dependencies
composer install

# Environment configuration
cp .env.example .env

# Generate application key
php artisan key:generate

# Run migrations and seed default data
php artisan migrate --seed

# Start the Laravel development server
php artisan serve

Backend local server URL: http://127.0.0.1:8000

2️⃣ Frontend Setup (React)

# Navigate to the frontend directory
cd frontend

# Install node dependencies
npm install

# Start the Vite development server
npm run dev

Frontend local server URL: http://localhost:5173

🔑 Admin Dashboard Access
Access the admin dashboard by clicking on the "Admin 🔒" link in the navigation header:

Username: admin

Password: admin123

💡 Key Features & Additional Notes
Dynamic Date Strip:

Automatic date strip synchronization upon selecting future dates from the picker.

Weekly navigation controls (❮ / ❯).

Quick reset button to jump back to today's date.

Validation & Checkout:

Phone number format validation tailored for Oman (+968 prefix or starting with digits 7/9).

Multiple payment methods supported (Cash on Arrival & Online Payment Gateway integration).

Admin Control Panel:

Manage court slots and adjust hourly rates.

Automated dynamic discounts based on selected hours.

Booking search and filtering (by phone number, date, status, and payment method).
