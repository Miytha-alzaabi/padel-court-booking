<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('court_closures', function (Blueprint $table) {
    $table->id();
    $table->foreignId('court_id')->constrained()->onDelete('cascade'); // الملعب المغلق للصيانة
    $table->string('reason'); // سبب الإغلاق (مثلا: صيانة دورية)
    $table->date('closure_date'); // تاريخ الإغلاق
    $table->time('start_time')->nullable();
    $table->time('end_time')->nullable();
    $table->timestamps();
});
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('court_closures');
    }
};
