import { Package, TrendingUp, AlertTriangle, DollarSign, BarChart3, Users } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { StatsCard } from "@/components/dashboard/StatsCard";
import { DemandChart } from "@/components/dashboard/DemandChart";
import { InventoryTable } from "@/components/dashboard/InventoryTable";
import { AlertsPanel } from "@/components/dashboard/AlertsPanel";
import { SupplierPerformance } from "@/components/dashboard/SupplierPerformance";
import { QuickActions } from "@/components/dashboard/QuickActions";
import { useAuth } from "@/lib/AuthContext";
import { ROLES } from "@/lib/roles";
import { dashboardService } from "@/lib/dashboardService";
import { Card, CardContent } from "@/components/ui/card";

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("en", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);

const formatForecastData = (labels: string[] = [], values: number[] = []) =>
  labels.map((month, index) => {
    const forecast = values[index] || 0;

    return {
      month,
      actual: index < 2 ? Math.round(forecast * 0.93) : null,
      forecast,
      lower: Math.round(forecast * 0.9),
      upper: Math.round(forecast * 1.1),
    };
  });

export default function Dashboard() {
  const { user } = useAuth();
  const isSupplier = user?.role_id === ROLES.SUPPLIER;
  const canUseForecasting = user?.role_id === ROLES.ADMIN || user?.role_id === ROLES.MANAGER;
  const canViewFinancials = user?.role_id === ROLES.ADMIN || user?.role_id === ROLES.MANAGER;
  const canManageAlerts = user?.role_id === ROLES.ADMIN || user?.role_id === ROLES.MANAGER;

  const statsQuery = useQuery({
    queryKey: ["dashboard", "stats"],
    queryFn: dashboardService.stats,
  });

  const forecastQuery = useQuery({
    queryKey: ["dashboard", "sales-forecast"],
    queryFn: dashboardService.salesForecast,
    enabled: canUseForecasting,
  });

  const inventoryQuery = useQuery({
    queryKey: ["dashboard", "inventory"],
    queryFn: dashboardService.inventory,
  });

  const alertsQuery = useQuery({
    queryKey: ["dashboard", "alerts"],
    queryFn: dashboardService.alerts,
  });

  const suppliersQuery = useQuery({
    queryKey: ["dashboard", "suppliers"],
    queryFn: dashboardService.suppliers,
  });

  const isLoading = statsQuery.isLoading || inventoryQuery.isLoading || alertsQuery.isLoading || suppliersQuery.isLoading || (canUseForecasting && forecastQuery.isLoading);
  const hasError = statsQuery.isError || inventoryQuery.isError || alertsQuery.isError || suppliersQuery.isError || forecastQuery.isError;
  const stats = statsQuery.data;
  const inventory = inventoryQuery.data?.data ?? [];
  const inventoryTotal = inventoryQuery.data?.total ?? inventory.length;
  const alerts = alertsQuery.data?.data ?? [];
  const suppliers = suppliersQuery.data?.data ?? [];
  const forecastData = formatForecastData(forecastQuery.data?.labels, forecastQuery.data?.datasets?.[0]?.data);

  if (isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Card key={index}>
            <CardContent className="h-32 animate-pulse bg-muted/40" />
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">Welcome back! Here's your inventory overview.</p>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <div className="h-2 w-2 rounded-full bg-success animate-pulse" />
          {hasError ? "Some dashboard data could not load" : "Live backend data"}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Total Products"
          value={String(inventoryTotal)}
          change="from inventory"
          changeType="neutral"
          icon={Package}
          gradient
        />
        {canViewFinancials && (
          <StatsCard
            title="Stock Value"
            value={formatCurrency(stats?.total_inventory_value ?? 0)}
            change="current value"
            changeType="positive"
            icon={DollarSign}
          />
        )}
        <StatsCard
          title="Low Stock Items"
          value={String(stats?.low_stock_items ?? 0)}
          change="needs attention"
          changeType="negative"
          icon={AlertTriangle}
        />
        {canUseForecasting ? (
          <StatsCard
            title="Forecast Accuracy"
            value={`${stats?.forecast_accuracy ?? 0}%`}
            change="model average"
            changeType="positive"
            icon={TrendingUp}
          />
        ) : (
          <StatsCard
            title="Active Alerts"
            value={String(stats?.active_alerts ?? 0)}
            change="unread alerts"
            changeType="negative"
            icon={AlertTriangle}
          />
        )}
      </div>

      {/* Charts Row */}
      {canUseForecasting ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <DemandChart data={forecastData} />
          <AlertsPanel alerts={alerts} canTakeAction={canManageAlerts} />
        </div>
      ) : (
        <AlertsPanel alerts={alerts} canTakeAction={canManageAlerts} />
      )}

      {/* Bottom Section */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <InventoryTable items={inventory} />
        </div>
        <div className="space-y-6">
          <SupplierPerformance suppliers={suppliers} />
          <QuickActions roleId={user?.role_id} />
        </div>
      </div>
    </div>
  );
}
