import { apiClient } from "@/lib/api";

export interface LowStockItem {
  id: number;
  inventory_id: number;
  sku: string;
  name: string;
  current_stock: number;
  reorder_point: number;
  supplier_id: number | null;
  supplier: string;
  urgency: "low" | "medium" | "high" | "critical";
  suggested_qty: number;
  unit_price: string | number;
}

export interface Reorder {
  id: number;
  order_number: string;
  quantity: number;
  unit_price: string | number;
  total_amount: string | number;
  status: "pending_approval" | "approved" | "accepted" | "rejected" | "shipped" | "in_transit" | "delivered" | "cancelled";
  urgency: "low" | "medium" | "high" | "critical";
  expected_delivery: string | null;
  shipping_date?: string | null;
  tracking_number?: string | null;
  courier_name?: string | null;
  actual_delivery: string | null;
  created_at: string;
  inventory?: { id: number; name: string; sku: string } | null;
  supplier?: { id: number; name: string } | null;
  notes?: string | null;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
}

export const reorderService = {
  lowStock: () => apiClient.get<LowStockItem[]>("/reorders/low-stock-alerts"),
  list: () => apiClient.get<PaginatedResponse<Reorder>>("/reorders?per_page=15"),
  pending: () => apiClient.get<Reorder[]>("/reorders/pending"),
  history: () => apiClient.get<Reorder[]>("/reorders/history"),
  create: (data: {
    inventory_id: number;
    supplier_id: number;
    quantity: number;
    unit_price: number;
    expected_delivery?: string;
    notes?: string;
  }) => apiClient.post("/reorders", data),
  approve: (id: number) => apiClient.patch(`/reorders/${id}/approve`, {}),
  accept: (id: number) => apiClient.patch(`/reorders/${id}/accept`, {}),
  reject: (id: number, rejectionReason: string) => apiClient.patch(`/reorders/${id}/reject`, { rejection_reason: rejectionReason }),
  ship: (id: number, data: { shipping_date: string }) =>
    apiClient.patch(`/reorders/${id}/ship`, data),
  show: (id: number) => apiClient.get<Reorder>(`/reorders/${id}`),
};
