import { apiClient } from "@/lib/api";
import type { Reorder } from "@/lib/reorderService";

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
}

export interface Supplier {
  id: number;
  name: string;
  contact_person: string;
  email: string;
  phone?: string | null;
  city?: string | null;
  country?: string | null;
  rating: number | string;
  on_time_delivery: number | string;
  quality_score: number | string;
  total_orders: number;
  active_orders: number;
  status: "active" | "inactive" | "preferred" | "under_review";
}

export interface SupplierMetrics {
  total_suppliers: number;
  active_suppliers: number;
  preferred_suppliers: number;
  average_rating: number;
  average_on_time_delivery: number;
  average_quality_score: number;
  active_orders: number;
  total_orders: number;
}

export type CreateSupplierPayload = {
  name: string;
  contact_person: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  country?: string;
  status: Supplier["status"];
};

export interface CommunicationLog {
  id: number;
  supplier?: Supplier | null;
  type: "email" | "phone" | "meeting" | "message";
  subject: string;
  status: "sent" | "received" | "scheduled" | "completed" | "cancelled";
  created_at: string;
}

export const supplierService = {
  list: (params: { search?: string; status?: string; perPage?: number }) => {
    const query = new URLSearchParams();

    if (params.search) query.set("search", params.search);
    if (params.status && params.status !== "all") query.set("status", params.status);
    query.set("per_page", String(params.perPage ?? 15));

    return apiClient.get<PaginatedResponse<Supplier>>(`/suppliers?${query.toString()}`);
  },
  metrics: () => apiClient.get<SupplierMetrics>("/suppliers/performance/metrics"),
  create: (data: CreateSupplierPayload) => apiClient.post<{ supplier: Supplier }>("/suppliers", data),
  communications: () => apiClient.get<PaginatedResponse<CommunicationLog>>("/suppliers/communications/logs?per_page=8"),
  orders: (supplierId: number) => apiClient.get<PaginatedResponse<Reorder>>(`/suppliers/${supplierId}/orders?per_page=20`),
  contact: (id: number, data: { type: string; subject: string; content?: string }) =>
    apiClient.post(`/suppliers/${id}/contact`, data),
};
