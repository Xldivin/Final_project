import { apiClient } from "@/lib/api";

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
}

export interface Report {
  id: number;
  name: string;
  type: "inventory" | "sales" | "supplier" | "forecast" | "reorder";
  format: "pdf" | "excel" | "csv";
  schedule: "manual" | "daily" | "weekly" | "monthly" | "quarterly";
  status: "pending" | "running" | "completed" | "failed";
  recipients?: string[] | null;
  last_run?: string | null;
  next_run?: string | null;
  file_path?: string | null;
}

export interface ReportTemplate {
  id: number;
  name: string;
  description: string;
  type: Report["type"];
}

export const reportService = {
  list: (params: { dateFrom?: string; dateTo?: string; status?: string; perPage?: number } = {}) => {
    const query = new URLSearchParams();

    query.set("per_page", String(params.perPage ?? 20));
    if (params.dateFrom) query.set("date_from", params.dateFrom);
    if (params.dateTo) query.set("date_to", params.dateTo);
    if (params.status && params.status !== "all") query.set("status", params.status);

    return apiClient.get<PaginatedResponse<Report>>(`/reports?${query.toString()}`);
  },
  templates: () => apiClient.get<ReportTemplate[]>("/reports/templates"),
  scheduled: () => apiClient.get<Report[]>("/reports/scheduled"),
  generate: (type: Report["type"], name?: string, format: Report["format"] = "pdf") =>
    apiClient.post<{ report: Report }>(`/reports/generate/${type}`, { name, format }),
  schedule: (id: number, schedule: Report["schedule"], recipients: string[] = []) =>
    apiClient.post<{ report: Report }>(`/reports/${id}/schedule`, { schedule, recipients }),
  download: (id: number) => apiClient.download(`/reports/${id}/download`),
  remove: (id: number) => apiClient.delete(`/reports/${id}`),
};
