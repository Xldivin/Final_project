# Smart Stock Flow Backend API

## Project Setup Complete ✅

The Laravel backend for Smart Stock Flow has been successfully set up with all API endpoints ready for use.

## Installation & Setup

### Prerequisites
- PHP 8.2+
- Composer
- PostgreSQL or MySQL
- Git

### Clone and Install
```bash
cd smart-stock-flow-be
composer install
cp .env.example .env
php artisan key:generate
```

### Database Setup
```bash
# Create database first, then:
php artisan migrate:fresh --seed
```

This will:
- Create all required database tables
- Add default roles (Admin, Supplier, Manager)
- Create sample users and inventory data

### Start Development Server
```bash
php artisan serve
```

Server runs at: http://127.0.0.1:8000

## API Documentation

### Base URL
```
http://127.0.0.1:8000/api
```

### Authentication Endpoints

#### Signup
```
POST /auth/signup
Body: {
  "name": "User Name",
  "email": "user@example.com",
  "password": "password",
  "password_confirmation": "password",
  "role_id": 3
}
```

#### Login
```
POST /auth/login
Body: {
  "email": "admin@example.com",
  "password": "password"
}
Response includes: user info + API token
```

#### Get Current User
```
GET /auth/me
Headers: Authorization: Bearer {token}
```

#### Logout
```
POST /auth/logout
Headers: Authorization: Bearer {token}
```

#### Refresh Token
```
POST /auth/refresh
Headers: Authorization: Bearer {token}
```

### Inventory Endpoints
All require authentication header: `Authorization: Bearer {token}`

#### List Inventory
```
GET /inventory?search=&per_page=15&sort=created_at&category=
```

#### Get Single Item
```
GET /inventory/{id}
```

#### Create Inventory Item
```
POST /inventory
Body: {
  "sku": "PROD001",
  "name": "Product Name",
  "category": "Category",
  "stock": 100,
  "threshold": 20,
  "price": 99.99
}
```

#### Update Inventory Item
```
PUT /inventory/{id}
Body: (same fields as create)
```

#### Partial Update
```
PATCH /inventory/{id}
Body: (partial fields)
```

#### Delete Inventory Item
```
DELETE /inventory/{id}
```

#### Import Inventory
```
POST /inventory/import
Body: multipart form-data with CSV file
```

#### Export Inventory
```
GET /inventory/export/{format}
Parameters: format = csv|excel|json
```

#### Low Stock Alerts
```
GET /inventory/low-stock/alerts
```

#### Inventory Statistics
```
GET /inventory/stats/overview
```

#### Inventory Trends
```
GET /inventory/trends/{period}
Parameters: period = daily|weekly|monthly|yearly
```

### Forecasting Endpoints
All require authentication header

#### Forecast Summary
```
GET /forecasting/summary
```

#### List Forecasting Models
```
GET /forecasting/models
```

#### Get Model Details
```
GET /forecasting/models/{id}
```

#### Generate Forecast
```
POST /forecasting/forecast
Body: {
  "inventory_id": 1,
  "period_days": 30,
  "include_seasonality": true
}
```

#### Seasonality Data
```
GET /forecasting/seasonality/{period}
Parameters: period = weekly|monthly|quarterly|yearly
```

#### Train Forecasting Model
```
POST /forecasting/train-model
Body: {
  "model_type": "arima|prophet|lstm",
  "training_data_months": 12
}
```

#### Accuracy Metrics
```
GET /forecasting/accuracy-metrics
```

#### Predict Demand
```
POST /forecasting/predict-demand
Body: {
  "inventory_id": 1,
  "forecast_days": 30
}
```

### Alert Endpoints
All require authentication header

#### List Alerts
```
GET /alerts?search=&type=&category=&per_page=15
```

#### Create Alert
```
POST /alerts
Body: {
  "inventory_id": 1,
  "type": "low_stock",
  "category": "inventory",
  "message": "Alert message",
  "severity": "high"
}
```

#### Get Alert
```
GET /alerts/{id}
```

#### Update Alert
```
PUT /alerts/{id}
Body: (alert fields)
```

#### Delete Alert
```
DELETE /alerts/{id}
```

#### Mark as Read
```
PATCH /alerts/{id}/read
```

#### Get Unread Count
```
GET /alerts/unread/count
```

#### Alerts by Category
```
GET /alerts/by-category/{category}
```

#### Alerts by Type
```
GET /alerts/by-type/{type}
```

#### Notification Rules
```
GET /alerts/notification-rules
POST /alerts/notification-rules
PUT /alerts/notification-rules/{id}
DELETE /alerts/notification-rules/{id}
```

### Reorder Endpoints
All require authentication header

#### List Reorders
```
GET /reorders?status=&supplier_id=&per_page=15
```

#### Create Reorder
```
POST /reorders
Body: {
  "inventory_id": 1,
  "supplier_id": 1,
  "quantity": 50,
  "estimated_cost": 500.00
}
```

#### Get Reorder
```
GET /reorders/{id}
```

#### Update Reorder
```
PUT /reorders/{id}
Body: (reorder fields)
```

#### Delete Reorder
```
DELETE /reorders/{id}
```

#### Approve Reorder
```
PATCH /reorders/{id}/approve
Body: {
  "approval_notes": "Approved"
}
```

#### Reject Reorder
```
PATCH /reorders/{id}/reject
Body: {
  "rejection_reason": "Reason"
}
```

#### Pending Reorders
```
GET /reorders/pending
```

#### Reorder History
```
GET /reorders/history?date_from=&date_to=
```

#### Low Stock Alerts
```
GET /reorders/low-stock-alerts
```

#### Reorder Thresholds
```
GET /reorders/thresholds
PUT /reorders/thresholds
Body: {
  "min_stock_threshold": 10,
  "reorder_quantity": 100
}
```

#### Auto Suggestions
```
GET /reorders/auto-suggestions
```

### Supplier Endpoints
All require authentication header

#### List Suppliers
```
GET /suppliers?search=&category=&per_page=15
```

#### Create Supplier
```
POST /suppliers
Body: {
  "name": "Supplier Name",
  "contact_person": "Contact Name",
  "email": "supplier@example.com",
  "phone": "+1234567890",
  "address": "Supplier Address",
  "category": "Electronics"
}
```

#### Get Supplier
```
GET /suppliers/{id}
```

#### Update Supplier
```
PUT /suppliers/{id}
Body: (supplier fields)
```

#### Delete Supplier
```
DELETE /suppliers/{id}
```

#### Supplier Performance
```
GET /suppliers/{id}/performance
```

#### Supplier Orders
```
GET /suppliers/{id}/orders
```

#### Contact Supplier
```
POST /suppliers/{id}/contact
Body: {
  "subject": "Subject",
  "message": "Message content"
}
```

#### Supplier Communications
```
GET /suppliers/{id}/communications
```

#### Performance Metrics
```
GET /suppliers/performance/metrics
```

#### Search Suppliers
```
GET /suppliers/search?q=search_term
```

#### Supplier Categories
```
GET /suppliers/categories
```

### Report Endpoints
All require authentication header

#### List Reports
```
GET /reports?type=&date_from=&date_to=&per_page=15
```

#### Create Report
```
POST /reports
Body: {
  "name": "Report Name",
  "type": "inventory|sales|forecast|supplier",
  "template": "standard",
  "date_from": "2026-01-01",
  "date_to": "2026-12-31"
}
```

#### Get Report
```
GET /reports/{id}
```

#### Update Report
```
PUT /reports/{id}
Body: (report fields)
```

#### Delete Report
```
DELETE /reports/{id}
```

#### Download Report
```
GET /reports/{id}/download
```

#### Schedule Report
```
POST /reports/{id}/schedule
Body: {
  "frequency": "daily|weekly|monthly",
  "email_recipients": ["user@example.com"],
  "format": "pdf|csv|excel"
}
```

#### Report Templates
```
GET /reports/templates
```

#### Generate Report
```
POST /reports/generate/{type}
Body: {
  "date_from": "2026-01-01",
  "date_to": "2026-12-31"
}
```

#### Scheduled Reports
```
GET /reports/scheduled
DELETE /reports/scheduled/{id}
```

### User Management Endpoints
All require authentication header

#### List Users
```
GET /users?search=&role_id=&is_active=true&per_page=15
```

#### Create User
```
POST /users
Body: {
  "name": "User Name",
  "email": "user@example.com",
  "password": "password",
  "password_confirmation": "password",
  "role_id": 3,
  "department": "Sales",
  "phone": "+1234567890"
}
```

#### Get User
```
GET /users/{id}
```

#### Update User
```
PUT /users/{id}
Body: (user fields)
```

#### Delete User
```
DELETE /users/{id}
```

#### List Roles
```
GET /users/roles
```

#### Create Role
```
POST /users/roles
Body: {
  "name": "Role Name",
  "description": "Role description",
  "permissions": "{\"perm1\": true, \"perm2\": false}",
  "is_default": false
}
```

#### Update Role
```
PUT /users/roles/{id}
Body: (role fields)
```

#### Activity Log
```
GET /users/activity?user_id=&action=&date_from=&date_to=&per_page=25
```

#### Security Settings
```
GET /users/security-settings
PUT /users/security-settings
Body: {
  "session_timeout": 480,
  "max_login_attempts": 5,
  "password_expiry_days": 90
}
```

#### Toggle MFA
```
PATCH /users/{id}/mfa
Body: {
  "enabled": true,
  "secret": "MFA_SECRET_CODE"
}
```

#### Change User Role
```
PATCH /users/{id}/role
Body: {
  "role_id": 2
}
```

### Dashboard Endpoints
All require authentication header

#### Dashboard Stats
```
GET /dashboard/stats
Returns: {
  "total_inventory_value": 125000.50,
  "low_stock_items": 15,
  "pending_reorders": 8,
  "active_alerts": 12,
  "supplier_performance_avg": 4.2,
  "forecast_accuracy": 87.5,
  "monthly_revenue": 45000.00,
  "inventory_turnover": 6.8
}
```

#### Inventory Trends Chart
```
GET /dashboard/charts/inventory-trends
```

#### Sales Forecast Chart
```
GET /dashboard/charts/sales-forecast
```

#### Recent Activity
```
GET /dashboard/recent-activity
```

## Sample Users

After running `php artisan migrate:fresh --seed`, the following users are created:

| Email | Password | Role |
|-------|----------|------|
| admin@example.com | password | Admin |
| manager@example.com | password | Manager |
| supplier@example.com | password | Supplier |

## Database Schema

### Roles
- Admin: Full system access
- Supplier: Supplier-related inventory and reorder access
- Manager: Inventory and supplier management

### Tables
- users: User accounts with authentication
- inventories: Product stock management
- forecastings: AI demand forecasting models
- alerts: System alerts and notifications
- notification_rules: Alert trigger rules
- reorders: Purchase reorder requests
- suppliers: Supplier information
- reports: Generated business reports
- roles: User role definitions
- activity_logs: User action audit trail
- communication_logs: Supplier communication history
- personal_access_tokens: API token storage

## Error Handling

All endpoints return appropriate HTTP status codes:

- **200**: Success
- **201**: Created successfully
- **400**: Bad request / Validation error
- **401**: Unauthorized / Invalid token
- **403**: Forbidden / Insufficient permissions
- **404**: Not found
- **422**: Unprocessable entity
- **500**: Server error

Error responses include a `message` field explaining the issue.

## Authentication

Use the `token` returned from `/auth/login` in the Authorization header for all protected endpoints:

```
Authorization: Bearer {token}
```

## Notes

- All timestamps are in UTC format
- Pagination defaults to 15 items per page
- Search is performed on multiple fields
- Filtering is case-insensitive
- All API responses are JSON format
- Database transactions are used for critical operations

## Next Steps

1. **Frontend Integration**: Connect the Vue.js frontend to these API endpoints
2. **Testing**: Run full integration tests
3. **Deployment**: Deploy to production server
4. **Monitoring**: Set up logs and alerts
5. **Documentation**: Generate API documentation via Swagger/OpenAPI
