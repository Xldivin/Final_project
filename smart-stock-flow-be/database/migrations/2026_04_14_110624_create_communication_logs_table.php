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
        Schema::create('communication_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('supplier_id')->constrained()->onDelete('cascade');
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->enum('type', ['email', 'phone', 'meeting', 'message']);
            $table->string('subject');
            $table->text('content')->nullable();
            $table->enum('status', ['sent', 'received', 'scheduled', 'completed', 'cancelled'])->default('sent');
            $table->timestamp('scheduled_at')->nullable();
            $table->json('metadata')->nullable(); // additional data like attachments, etc.
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('communication_logs');
    }
};
