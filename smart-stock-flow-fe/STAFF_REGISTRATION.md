# Admin User Registration Feature

## Overview
Admin users can now register admins, suppliers, and managers through the "Register User" page.

## Features

### 1. Admin-Only Access
- Only users with `role_id = 1` (Admin) can access `/register-staff`
- Non-admin users are automatically redirected to the dashboard
- The page is protected by `AdminRoute` component

### 2. Sidebar Integration
- "Register User" menu item appears ONLY to admin users
- Uses `UserPlus` icon for visual identification
- Located at the bottom of the navigation menu

### 3. Staff Registration Form
Admins can set:
- **Full Name** (required)
- **Email Address** (required, must be unique)
- **Department** (optional)
- **Phone Number** (optional)
- **Password** (required, min 8 characters)
- **Password Confirmation** (required, must match)
- **Role** (required):
  - Admin (role_id = 1)
  - Supplier (role_id = 3)
  - Manager (role_id = 2)

### 4. Default Behavior
- New users registering via `/signup` get the default Supplier role automatically
- Admins can assign any role when registering users through this page

## Files Created/Modified

### New Files
- `src/pages/RegisterStaff.tsx` - Staff registration page
- `src/components/AdminRoute.tsx` - Admin-only route protection

### Modified Files
- `src/App.tsx` - Added RegisterStaff route with AdminRoute protection
- `src/components/layout/AppSidebar.tsx` - Added admin-only menu item

## Route Access
```
/register-staff  →  Admin only  →  RegisterStaff page
```

## API Endpoint Used
```
POST /api/users
```

## Role Descriptions
- **Admin (1)**: Full system access, manage users and settings
- **Supplier (3)**: View supplier-related inventory and reorder information
- **Manager (2)**: Inventory management, supplier management, view reports

## Usage
1. Login as admin (admin@example.com / password)
2. Click "Register Staff" in sidebar
3. Fill in staff details
4. Select appropriate role
5. Click "Register Staff Member"
6. Staff member receives credentials and can login
