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
        Schema::create('reports', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('type'); // inventory, sales, supplier, forecast
            $table->string('format'); // pdf, excel, csv
            $table->enum('schedule', ['manual', 'daily', 'weekly', 'monthly', 'quarterly'])->default('manual');
            $table->json('parameters')->nullable(); // report parameters
            $table->string('file_path')->nullable(); // generated file path
            $table->enum('status', ['pending', 'running', 'completed', 'failed'])->default('pending');
            $table->timestamp('last_run')->nullable();
            $table->timestamp('next_run')->nullable();
            $table->json('recipients')->nullable(); // email recipients
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('reports');
    }
};
