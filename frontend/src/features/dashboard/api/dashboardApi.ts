// features/dashboard/api/dashboardApi.ts

import {
  CatalogHealthMetrics,
  DashboardData,
  DashboardRange,
  DashboardResponse,
} from "@/features/dashboard/types";
import api from "@/lib/axios";

export const dashboardApi = {
  getAnalytics: async (
    range: DashboardRange = "7d",
  ): Promise<DashboardData> => {
    const response = await api.get<DashboardResponse>("/dashboard/analytics", {
      params: { range },
    });
    return response.data.data;
  },
  refreshCatalogHealth: async (): Promise<CatalogHealthMetrics | null> => {
    const response = await api.get<{
      status: string;
      data: CatalogHealthMetrics | null;
    }>("/dashboard/catalog-health", {
      params: { refresh: 1 },
    });
    return response.data.data;
  },
};
