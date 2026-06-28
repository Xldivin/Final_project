import { apiClient } from "@/lib/api";

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
}

export interface Role {
  id: number;
  name: "admin" | "manager" | "supplier" | string;
  description?: string | null;
  permissions: string[];
  is_default: boolean;
  users_count?: number;
}

export interface SystemUser {
  id: number;
  name: string;
  email: string;
  role_id: number;
  supplier_id?: number | null;
  department?: string | null;
  phone?: string | null;
  is_active: boolean;
  last_login_at?: string | null;
  mfa_enabled?: boolean;
  role?: Role | null;
}

export interface ActivityLog {
  id: number;
  action: string;
  description?: string | null;
  ip_address?: string | null;
  created_at: string;
  user?: Pick<SystemUser, "id" | "name" | "email"> | null;
}

export interface SecuritySettings {
  password_policy: {
    min_length: number;
    require_uppercase: boolean;
    require_numbers: boolean;
    require_symbols: boolean;
  };
  session_timeout: number;
  max_login_attempts: number;
  mfa_required: boolean;
  password_expiry_days: number;
}

export interface CreateUserPayload {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
  role_id: number;
  supplier_id?: number | null;
  department?: string;
  phone?: string;
  is_active?: boolean;
}

export const userService = {
  list: (params: { search?: string; roleId?: string; isActive?: string; perPage?: number }) => {
    const query = new URLSearchParams();

    if (params.search) query.set("search", params.search);
    if (params.roleId && params.roleId !== "all") query.set("role_id", params.roleId);
    if (params.isActive && params.isActive !== "all") query.set("is_active", params.isActive);
    query.set("per_page", String(params.perPage ?? 20));

    return apiClient.get<PaginatedResponse<SystemUser>>(`/users?${query.toString()}`);
  },
  roles: () => apiClient.get<Role[]>("/users/roles"),
  create: (data: CreateUserPayload) => apiClient.post<{ user: SystemUser; message: string }>("/users", data),
  activity: () => apiClient.get<PaginatedResponse<ActivityLog>>("/users/activity?per_page=25"),
  securitySettings: () => apiClient.get<SecuritySettings>("/users/security-settings"),
  toggleMfa: (id: number, enabled: boolean) => apiClient.patch(`/users/${id}/mfa`, { enabled, secret: enabled ? "managed-by-system" : null }),
  changeRole: (id: number, roleId: number) => apiClient.patch(`/users/${id}/role`, { role_id: roleId }),
};
