<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Role;
use App\Models\Inventory;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // Create roles
        $adminRole = Role::create([
            'name' => 'Admin',
            'description' => 'System Administrator',
            'permissions' => json_encode([
                'users.manage',
                'inventory.manage',
                'reports.view',
                'settings.manage'
            ]),
            'is_default' => false
        ]);

        $managerRole = Role::create([
            'name' => 'Manager',
            'description' => 'Inventory Manager',
            'permissions' => json_encode([
                'inventory.manage',
                'reports.view',
                'suppliers.manage'
            ]),
            'is_default' => false
        ]);

        $supplierRole = Role::create([
            'name' => 'Supplier',
            'description' => 'Supplier Account',
            'permissions' => json_encode([
                'inventory.view',
                'reorders.view',
                'suppliers.view'
            ]),
            'is_default' => true
        ]);

        // Create admin user
        $adminUser = User::create([
            'name' => 'Admin User',
            'email' => 'admin@example.com',
            'password' => Hash::make('password'),
            'role_id' => $adminRole->id,
            'department' => 'IT',
            'is_active' => true
        ]);

        // Create manager user
        $managerUser = User::create([
            'name' => 'Manager User',
            'email' => 'manager@example.com',
            'password' => Hash::make('password'),
            'role_id' => $managerRole->id,
            'department' => 'Operations',
            'is_active' => true
        ]);

        // Create supplier user
        $supplierUser = User::create([
            'name' => 'Supplier User',
            'email' => 'supplier@example.com',
            'password' => Hash::make('password'),
            'role_id' => $supplierRole->id,
            'department' => 'Suppliers',
            'is_active' => true
        ]);

        // Create sample inventory items
        $wirelessMouse = Inventory::create([
            'sku' => 'PROD001',
            'name' => 'Wireless Mouse',
            'category' => 'Electronics',
            'stock' => 150,
            'threshold' => 20,
            'price' => 25.99,
            'trend' => 'stable'
        ]);

        $mechanicalKeyboard = Inventory::create([
            'sku' => 'PROD002',
            'name' => 'Mechanical Keyboard',
            'category' => 'Electronics',
            'stock' => 75,
            'threshold' => 15,
            'price' => 89.99,
            'trend' => 'up'
        ]);

        $usbCable = Inventory::create([
            'sku' => 'PROD003',
            'name' => 'USB Cable',
            'category' => 'Accessories',
            'stock' => 8,
            'threshold' => 25,
            'price' => 12.99,
            'trend' => 'down'
        ]);

        $laptopStand = Inventory::create([
            'sku' => 'PROD004',
            'name' => 'Ergonomic Laptop Stand',
            'category' => 'Accessories',
            'stock' => 12,
            'threshold' => 30,
            'price' => 79.99,
            'trend' => 'down',
            'metadata' => ['sold_30_days' => 96]
        ]);

        $webcam = Inventory::create([
            'sku' => 'PROD005',
            'name' => 'Webcam HD 1080p',
            'category' => 'Electronics',
            'stock' => 8,
            'threshold' => 20,
            'price' => 69.99,
            'trend' => 'down',
            'metadata' => ['sold_30_days' => 88]
        ]);

        $deskOrganizer = Inventory::create([
            'sku' => 'PROD006',
            'name' => 'Desk Organizer Set',
            'category' => 'Office',
            'stock' => 156,
            'threshold' => 50,
            'price' => 34.99,
            'trend' => 'up',
            'metadata' => ['sold_30_days' => 149]
        ]);

        $now = now();

        DB::table('suppliers')->insert([
            [
                'name' => 'TechCorp Industries',
                'contact_person' => 'John Smith',
                'email' => 'john@techcorp.com',
                'phone' => '+1 555-0101',
                'address' => '120 Market Street',
                'city' => 'San Francisco',
                'country' => 'USA',
                'rating' => 4.80,
                'on_time_delivery' => 96.00,
                'quality_score' => 98.00,
                'total_orders' => 156,
                'active_orders' => 3,
                'status' => 'preferred',
                'performance_metrics' => json_encode(['cost_score' => 92, 'lead_time_days' => 5]),
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'name' => 'ElectroSupply Co',
                'contact_person' => 'Sarah Johnson',
                'email' => 'sarah@electrosupply.com',
                'phone' => '+1 555-0102',
                'address' => '88 Innovation Drive',
                'city' => 'Austin',
                'country' => 'USA',
                'rating' => 4.50,
                'on_time_delivery' => 92.00,
                'quality_score' => 95.00,
                'total_orders' => 89,
                'active_orders' => 2,
                'status' => 'active',
                'performance_metrics' => json_encode(['cost_score' => 88, 'lead_time_days' => 7]),
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'name' => 'OfficePro Solutions',
                'contact_person' => 'Mike Davis',
                'email' => 'mike@officepro.com',
                'phone' => '+1 555-0103',
                'address' => '44 Commerce Avenue',
                'city' => 'Chicago',
                'country' => 'USA',
                'rating' => 4.20,
                'on_time_delivery' => 88.00,
                'quality_score' => 91.00,
                'total_orders' => 67,
                'active_orders' => 1,
                'status' => 'active',
                'performance_metrics' => json_encode(['cost_score' => 84, 'lead_time_days' => 9]),
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'name' => 'LightWorks Ltd',
                'contact_person' => 'Emily Chen',
                'email' => 'emily@lightworks.com',
                'phone' => '+1 555-0104',
                'address' => '12 Warehouse Road',
                'city' => 'Seattle',
                'country' => 'USA',
                'rating' => 4.60,
                'on_time_delivery' => 94.00,
                'quality_score' => 97.00,
                'total_orders' => 45,
                'active_orders' => 0,
                'status' => 'active',
                'performance_metrics' => json_encode(['cost_score' => 90, 'lead_time_days' => 6]),
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ]);

        $suppliers = DB::table('suppliers')->pluck('id', 'name');

        $supplierUser->update([
            'supplier_id' => $suppliers['TechCorp Industries'],
        ]);

        DB::table('reorders')->insert([
            [
                'order_number' => 'PO-2026-001',
                'inventory_id' => $usbCable->id,
                'supplier_id' => $suppliers['ElectroSupply Co'],
                'quantity' => 100,
                'unit_price' => 10.50,
                'total_amount' => 1050.00,
                'status' => 'pending_approval',
                'urgency' => 'critical',
                'notes' => 'Auto-suggested because stock is below threshold.',
                'expected_delivery' => $now->copy()->addDays(7),
                'actual_delivery' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'order_number' => 'PO-2026-002',
                'inventory_id' => $laptopStand->id,
                'supplier_id' => $suppliers['OfficePro Solutions'],
                'quantity' => 75,
                'unit_price' => 65.00,
                'total_amount' => 4875.00,
                'status' => 'approved',
                'urgency' => 'high',
                'notes' => 'Approved by operations manager.',
                'expected_delivery' => $now->copy()->addDays(10),
                'actual_delivery' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'order_number' => 'PO-2026-003',
                'inventory_id' => $webcam->id,
                'supplier_id' => $suppliers['TechCorp Industries'],
                'quantity' => 60,
                'unit_price' => 55.00,
                'total_amount' => 3300.00,
                'status' => 'in_transit',
                'urgency' => 'high',
                'notes' => 'Shipment dispatched by supplier.',
                'expected_delivery' => $now->copy()->addDays(3),
                'actual_delivery' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'order_number' => 'PO-2026-004',
                'inventory_id' => $mechanicalKeyboard->id,
                'supplier_id' => $suppliers['TechCorp Industries'],
                'quantity' => 40,
                'unit_price' => 72.00,
                'total_amount' => 2880.00,
                'status' => 'delivered',
                'urgency' => 'medium',
                'notes' => 'Received and verified at warehouse.',
                'expected_delivery' => $now->copy()->subDays(1),
                'actual_delivery' => $now->copy()->subHours(8),
                'created_at' => $now->copy()->subDays(8),
                'updated_at' => $now,
            ],
        ]);

        DB::table('alerts')->insert([
            [
                'title' => 'Stock Out Imminent',
                'message' => 'Ergonomic Laptop Stand will be out of stock in 2 days based on current demand.',
                'type' => 'critical',
                'category' => 'inventory',
                'read' => false,
                'data' => json_encode(['inventory_id' => $laptopStand->id, 'sku' => $laptopStand->sku]),
                'resolved_at' => null,
                'created_at' => $now->copy()->subMinutes(5),
                'updated_at' => $now,
            ],
            [
                'title' => 'New Shipment Arriving',
                'message' => 'PO-2026-003 from TechCorp Industries is expected in 3 days.',
                'type' => 'info',
                'category' => 'orders',
                'read' => false,
                'data' => json_encode(['order_number' => 'PO-2026-003']),
                'resolved_at' => null,
                'created_at' => $now->copy()->subHours(2),
                'updated_at' => $now,
            ],
            [
                'title' => 'Delivery Completed',
                'message' => 'PO-2026-004 was delivered and verified at warehouse.',
                'type' => 'success',
                'category' => 'orders',
                'read' => true,
                'data' => json_encode(['order_number' => 'PO-2026-004']),
                'resolved_at' => $now->copy()->subHours(4),
                'created_at' => $now->copy()->subHours(4),
                'updated_at' => $now,
            ],
        ]);

        DB::table('notification_rules')->insert([
            [
                'name' => 'Low Stock Alert',
                'description' => 'Notify when stock falls below the configured threshold.',
                'trigger_type' => 'low_stock',
                'conditions' => json_encode(['stock_less_than_threshold' => true]),
                'channels' => json_encode(['email', 'app']),
                'recipients' => json_encode([$adminUser->email, $managerUser->email]),
                'enabled' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'name' => 'Forecast Deviation',
                'description' => 'Notify when actual demand differs from forecast by more than 10%.',
                'trigger_type' => 'forecast_deviation',
                'conditions' => json_encode(['deviation_percent' => 10]),
                'channels' => json_encode(['email', 'app']),
                'recipients' => json_encode([$managerUser->email]),
                'enabled' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'name' => 'Supplier Delay',
                'description' => 'Notify when supplier delivery dates are delayed.',
                'trigger_type' => 'supplier_delay',
                'conditions' => json_encode(['delay_days' => 2]),
                'channels' => json_encode(['email']),
                'recipients' => json_encode([$managerUser->email, $supplierUser->email]),
                'enabled' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ]);

        DB::table('reports')->insert([
            [
                'name' => 'Monthly Inventory Summary',
                'type' => 'inventory',
                'format' => 'pdf',
                'schedule' => 'monthly',
                'parameters' => json_encode(['include_low_stock' => true]),
                'file_path' => 'reports/monthly-inventory-summary.pdf',
                'status' => 'completed',
                'last_run' => $now->copy()->subDays(3),
                'next_run' => $now->copy()->addMonth(),
                'recipients' => json_encode([$adminUser->email, $managerUser->email]),
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'name' => 'Supplier Performance Q2',
                'type' => 'supplier',
                'format' => 'excel',
                'schedule' => 'quarterly',
                'parameters' => json_encode(['minimum_rating' => 4]),
                'file_path' => 'reports/supplier-performance-q2.xlsx',
                'status' => 'completed',
                'last_run' => $now->copy()->subWeek(),
                'next_run' => $now->copy()->addQuarter(),
                'recipients' => json_encode([$adminUser->email]),
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ]);

        DB::table('activity_logs')->insert([
            [
                'user_id' => $adminUser->id,
                'action' => 'created_user',
                'model_type' => 'User',
                'model_id' => $supplierUser->id,
                'description' => 'Created supplier user account.',
                'old_values' => null,
                'new_values' => json_encode(['email' => $supplierUser->email, 'role' => 'Supplier']),
                'ip_address' => '192.168.1.100',
                'user_agent' => 'Seeder',
                'created_at' => $now->copy()->subDays(2),
                'updated_at' => $now,
            ],
            [
                'user_id' => $managerUser->id,
                'action' => 'approved_reorder',
                'model_type' => 'Reorder',
                'model_id' => 2,
                'description' => 'Approved purchase order PO-2026-002.',
                'old_values' => json_encode(['status' => 'pending_approval']),
                'new_values' => json_encode(['status' => 'approved']),
                'ip_address' => '192.168.1.105',
                'user_agent' => 'Seeder',
                'created_at' => $now->copy()->subDay(),
                'updated_at' => $now,
            ],
            [
                'user_id' => $supplierUser->id,
                'action' => 'viewed_reorders',
                'model_type' => 'Reorder',
                'model_id' => null,
                'description' => 'Supplier viewed assigned reorder records.',
                'old_values' => null,
                'new_values' => null,
                'ip_address' => '192.168.1.120',
                'user_agent' => 'Seeder',
                'created_at' => $now->copy()->subHours(4),
                'updated_at' => $now,
            ],
        ]);

        DB::table('communication_logs')->insert([
            [
                'supplier_id' => $suppliers['TechCorp Industries'],
                'user_id' => $managerUser->id,
                'type' => 'email',
                'subject' => 'Delivery Schedule Update',
                'content' => 'Please confirm the expected delivery date for PO-2026-003.',
                'status' => 'sent',
                'scheduled_at' => null,
                'metadata' => json_encode(['order_number' => 'PO-2026-003']),
                'created_at' => $now->copy()->subHours(6),
                'updated_at' => $now,
            ],
            [
                'supplier_id' => $suppliers['ElectroSupply Co'],
                'user_id' => $managerUser->id,
                'type' => 'phone',
                'subject' => 'USB Cable Reorder Confirmation',
                'content' => 'Supplier confirmed available quantity for urgent reorder.',
                'status' => 'completed',
                'scheduled_at' => null,
                'metadata' => json_encode(['inventory_id' => $usbCable->id]),
                'created_at' => $now->copy()->subDay(),
                'updated_at' => $now,
            ],
            [
                'supplier_id' => $suppliers['OfficePro Solutions'],
                'user_id' => $adminUser->id,
                'type' => 'meeting',
                'subject' => 'Quarterly Supplier Review',
                'content' => 'Review pricing, lead times, and quality score.',
                'status' => 'scheduled',
                'scheduled_at' => $now->copy()->addDays(5),
                'metadata' => json_encode(['location' => 'Online']),
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ]);
    }
}
