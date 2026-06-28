import { apiClient } from "@/lib/api";

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
}

export interface AlertItem {
  id: number;
  title: string;
  message: string;
  type: "critical" | "warning" | "info" | "success";
  category: string;
  read: boolean;
  data?: Record<string, unknown> | null;
  resolved_at?: string | null;
  created_at: string;
}

export interface NotificationRule {
  id: number;
  name: string;
  description?: string | null;
  trigger_type: string;
  conditions: Record<string, unknown>;
  channels: string[];
  recipients: string[];
  enabled: boolean;
}

export const alertService = {
  list: (params: { search?: string; category?: string; read?: string; perPage?: number }) => {
    const query = new URLSearchParams();

    if (params.category && params.category !== "all" && params.category !== "unread") query.set("category", params.category);
    if (params.read && params.read !== "all") query.set("read", params.read);
    query.set("per_page", String(params.perPage ?? 25));

    return apiClient.get<PaginatedResponse<AlertItem>>(`/alerts?${query.toString()}`);
  },
  unreadCount: () => apiClient.get<{ count: number }>("/alerts/unread/count"),
  markRead: (id: number) => apiClient.patch(`/alerts/${id}/read`, {}),
  updateRule: (id: number, data: Partial<NotificationRule>) => apiClient.put(`/alerts/notification-rules/${id}`, data),
  notificationRules: () => apiClient.get<NotificationRule[]>("/alerts/notification-rules"),
};
