import { apiClient } from "@/lib/api";

export interface DashboardStats {
  total_inventory_value: number;
  low_stock_items: number;
  pending_reorders: number;
  active_alerts: number;
  supplier_performance_avg: number;
  forecast_accuracy: number;
  monthly_revenue: number;
  inventory_turnover: number;
}

export interface ChartDataset {
  label: string;
  data: number[];
}

export interface DashboardChart {
  labels: string[];
  datasets: ChartDataset[];
}

export interface PaginatedResponse<T> {
  data: T[];
  total?: number;
}

export interface DashboardInventoryItem {
  id: number;
  sku: string;
  name: string;
  category: string;
  stock: number;
  threshold: number;
}

export interface DashboardAlert {
  id: number;
  title: string;
  message: string;
  type: "critical" | "warning" | "info" | "success";
  category: string;
  read: boolean;
  created_at: string;
}

export interface DashboardSupplier {
  id: number;
  name: string;
  on_time_delivery: number;
  quality_score: number;
  rating: number;
  total_orders: number;
  status: string;
}

export const dashboardService = {
  stats: () => apiClient.get<DashboardStats>("/dashboard/stats"),
  salesForecast: () => apiClient.get<DashboardChart>("/dashboard/charts/sales-forecast"),
  inventory: () => apiClient.get<PaginatedResponse<DashboardInventoryItem>>("/inventory?per_page=6"),
  alerts: () => apiClient.get<PaginatedResponse<DashboardAlert>>("/alerts?per_page=4&read=false"),
  suppliers: () => apiClient.get<PaginatedResponse<DashboardSupplier>>("/suppliers?per_page=4"),
};
