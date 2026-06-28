import { forecastingService } from "@/lib/forecastingService";
import { inventoryService } from "@/lib/inventoryService";

export const historicalService = {
  historicalData: () => forecastingService.historicalData(),
  forecastRuns: () => forecastingService.models(),
  inventory: () => inventoryService.list({ perPage: 100 }),
};
