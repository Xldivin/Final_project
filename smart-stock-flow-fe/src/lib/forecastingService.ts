import { apiClient } from "@/lib/api";

export interface ForecastingSummary {
  total_models: number;
  active_models: number;
  average_accuracy: number | null;
  last_updated: string | null;
}

export interface ForecastingModel {
  id: number;
  name: string;
  type: string;
  accuracy: number;
  mape: number;
  last_trained: string | null;
  status: "active" | "training" | "inactive";
}

export interface ForecastingDetails {
  id: number;
  model_name: string;
  model_type: string;
  accuracy: number;
  mape: number;
  forecast_data?: Array<{ month: string; forecast: number }>;
  last_trained: string | null;
  status: "active" | "training" | "inactive";
}

export interface HistoricalForecastPoint {
  model: string;
  month: string | null;
  forecast: number | null;
}

export interface ForecastRunResponse {
  message: string;
  forecast_id: number;
  forecast: {
    product_id: number;
    model: string;
    horizon_days: number;
    total_forecast_demand: number;
    daily_forecast: Array<{ date: string; forecast_demand: number }>;
  };
  recommendation: {
    product_id: number;
    current_stock: number;
    forecast_demand: number;
    safety_stock: number;
    reorder_point: number;
    recommended_order_quantity: number;
    stock_status: string;
  };
}

export interface TrainModelsResponse {
  message: string;
  best_model: string;
  metrics: Record<string, { mae?: number; rmse?: number; r2?: number; mape?: number; error?: string }>;
  feature_columns: string[];
}

export const forecastingService = {
  summary: () => apiClient.get<ForecastingSummary>("/forecasting/summary"),
  models: () => apiClient.get<ForecastingModel[]>("/forecasting/models"),
  details: (id: number) => apiClient.get<ForecastingDetails>(`/forecasting/models/${id}`),
  historicalData: () => apiClient.get<HistoricalForecastPoint[]>("/forecasting/historical-data"),
  train: (includeLstm = false) => apiClient.post<TrainModelsResponse>("/forecasting/train-model", { include_lstm: includeLstm }),
  run: (data: { modelType?: string; productId?: number; horizonDays?: number }) =>
    apiClient.post<ForecastRunResponse>("/forecasting/forecast", {
      model_type: data.modelType,
      product_id: data.productId,
      horizon_days: data.horizonDays,
    }),
};
