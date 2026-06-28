<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (!Schema::hasColumn('users', 'supplier_id')) {
                $table->foreignId('supplier_id')->nullable()->after('role_id')->constrained()->onDelete('set null');
            }
        });

        $defaultSupplierId = DB::table('suppliers')->where('name', 'TechCorp Industries')->value('id')
            ?? DB::table('suppliers')->orderBy('id')->value('id');

        if ($defaultSupplierId) {
            DB::table('users')
                ->where('email', 'supplier@example.com')
                ->whereNull('supplier_id')
                ->update(['supplier_id' => $defaultSupplierId]);
        }

        Schema::table('reorders', function (Blueprint $table) {
            if (!Schema::hasColumn('reorders', 'shipping_date')) {
                $table->timestamp('shipping_date')->nullable()->after('expected_delivery');
            }
            if (!Schema::hasColumn('reorders', 'tracking_number')) {
                $table->string('tracking_number')->nullable()->after('shipping_date');
            }
            if (!Schema::hasColumn('reorders', 'courier_name')) {
                $table->string('courier_name')->nullable()->after('tracking_number');
            }
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement("ALTER TABLE reorders DROP CONSTRAINT IF EXISTS reorders_status_check");
            DB::statement("ALTER TABLE reorders ADD CONSTRAINT reorders_status_check CHECK (status IN ('pending_approval', 'approved', 'accepted', 'rejected', 'shipped', 'in_transit', 'delivered', 'cancelled'))");
        }
    }

    public function down(): void
    {
        DB::table('reorders')->whereIn('status', ['accepted', 'shipped'])->update(['status' => 'in_transit']);
        DB::table('reorders')->where('status', 'rejected')->update(['status' => 'cancelled']);

        if (DB::getDriverName() === 'pgsql') {
            DB::statement("ALTER TABLE reorders DROP CONSTRAINT IF EXISTS reorders_status_check");
            DB::statement("ALTER TABLE reorders ADD CONSTRAINT reorders_status_check CHECK (status IN ('pending_approval', 'approved', 'in_transit', 'delivered', 'cancelled'))");
        }

        Schema::table('reorders', function (Blueprint $table) {
            if (Schema::hasColumn('reorders', 'shipping_date')) {
                $table->dropColumn(['shipping_date', 'tracking_number', 'courier_name']);
            }
        });

        Schema::table('users', function (Blueprint $table) {
            if (Schema::hasColumn('users', 'supplier_id')) {
                $table->dropForeign(['supplier_id']);
                $table->dropColumn('supplier_id');
            }
        });
    }
};
