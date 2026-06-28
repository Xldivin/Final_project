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
        Schema::create('forecastings', function (Blueprint $table) {
            $table->id();
            $table->string('model_name');
            $table->string('model_type'); // arima, lstm, prophet, xgboost
            $table->decimal('accuracy', 5, 2); // percentage
            $table->decimal('mape', 5, 2); // mean absolute percentage error
            $table->json('forecast_data')->nullable();
            $table->timestamp('last_trained')->nullable();
            $table->enum('status', ['active', 'training', 'inactive'])->default('inactive');
            $table->json('configuration')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('forecastings');
    }
};
