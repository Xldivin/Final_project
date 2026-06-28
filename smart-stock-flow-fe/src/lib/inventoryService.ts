import { apiClient } from "@/lib/api";

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
}

export interface InventoryExportResponse {
  data: InventoryItem[];
  total: number;
}

export interface InventoryItem {
  id: number;
  sku: string;
  name: string;
  category: string;
  stock: number;
  threshold: number;
  price: string | number;
  trend: "up" | "down" | "stable";
  metadata?: {
    sold_30_days?: number;
  } | null;
  created_at: string;
  updated_at: string;
}

export const inventoryService = {
  list: (params: { search?: string; category?: string; status?: string; perPage?: number }) => {
    const query = new URLSearchParams();

    if (params.search) query.set("search", params.search);
    if (params.category && params.category !== "all") query.set("category", params.category);
    if (params.status && params.status !== "all") query.set("status", params.status);
    query.set("per_page", String(params.perPage ?? 15));

    return apiClient.get<PaginatedResponse<InventoryItem>>(`/inventory?${query.toString()}`);
  },
  create: (data: Partial<InventoryItem>) => apiClient.post("/inventory", data),
  update: (id: number, data: Partial<InventoryItem>) => apiClient.put(`/inventory/${id}`, data),
  remove: (id: number) => apiClient.delete(`/inventory/${id}`),
  export: () => apiClient.get<InventoryExportResponse>("/inventory/export/json"),
};
