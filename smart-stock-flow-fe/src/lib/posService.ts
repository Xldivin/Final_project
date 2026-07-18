import { apiClient } from "@/lib/api";
import type { PaginatedResponse } from "@/lib/inventoryService";

export interface PosTransactionItem {
  id: number;
  inventory_id: number;
  sku: string;
  product_name: string;
  quantity: number;
  unit_price: string | number;
  line_total: string | number;
}

export interface PosTransaction {
  id: number;
  transaction_number: string;
  subtotal: string | number;
  total: string | number;
  paid_amount?: string | number | null;
  change_amount?: string | number | null;
  status: "completed" | "void";
  created_at: string;
  items: PosTransactionItem[];
}

export const posService = {
  transactions: () => apiClient.get<PaginatedResponse<PosTransaction>>("/pos/transactions?per_page=10"),
  checkout: (data: { items: { inventory_id: number; quantity: number }[]; paid_amount?: number }) =>
    apiClient.post<{ message: string; transaction: PosTransaction }>("/pos/checkout", data),
};
