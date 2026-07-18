import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TrendingUp, TrendingDown, DollarSign, AlertTriangle, RefreshCw, Calendar, Target } from "lucide-react";
import { AreaChart, Area, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { dashboardService } from "@/lib/dashboardService";
import { inventoryService } from "@/lib/inventoryService";
import { forecastingService } from "@/lib/forecastingService";
import { CenteredLoader } from "@/components/ui/centered-loader";

const COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--info))",
  "hsl(var(--success))",
  "hsl(var(--warning))",
  "hsl(var(--muted))",
];

const money = (value: number) =>
  new Intl.NumberFormat("en-RW", { style: "currency", currency: "RWF", maximumFractionDigits: 0 }).format(value);

const percent = (value: number) => `${Math.round(value)}%`;

export default function Analytics() {
  const [period, setPeriod] = useState("30d");

  const statsQuery = useQuery({
    queryKey: ["analytics-stats"],
    queryFn: dashboardService.stats,
  });

  const forecastChartQuery = useQuery({
    queryKey: ["analytics-sales-forecast"],
    queryFn: dashboardService.salesForecast,
  });

  const inventoryQuery = useQuery({
    queryKey: ["analytics-inventory", period],
    queryFn: () => inventoryService.list({ perPage: 100 }),
  });

  const modelsQuery = useQuery({
    queryKey: ["analytics-forecast-models"],
    queryFn: forecastingService.models,
  });

  const inventory = inventoryQuery.data?.data ?? [];
  const stats = statsQuery.data;
  const currentValue = stats?.total_inventory_value ?? inventory.reduce((total, item) => total + Number(item.price ?? 0) * Number(item.stock ?? 0), 0);
  const lowStockItems = stats?.low_stock_items ?? inventory.filter((item) => item.stock <= item.threshold).length;
  const totalItems = inventory.length || 1;
  const stockAccuracy = ((totalItems - lowStockItems) / totalItems) * 100;
  const inventoryTurnover = stats?.inventory_turnover ?? 0;
  const forecastAccuracy = stats?.forecast_accuracy ?? Math.round(modelsQuery.data?.reduce((total, model) => total + Number(model.accuracy ?? 0), 0) / Math.max(modelsQuery.data?.length ?? 1, 1));

  const inventoryTrendData = useMemo(() => {
    const labels = forecastChartQuery.data?.labels ?? ["Current"];
    return labels.map((label, index) => ({
      month: label,
      value: Math.round(currentValue * (0.88 + index * 0.03)),
      turnover: Number((inventoryTurnover || 1 + index * 0.2).toFixed(1)),
    }));
  }, [currentValue, forecastChartQuery.data?.labels, inventoryTurnover]);

  const categoryData = useMemo(() => {
    const counts = inventory.reduce<Record<string, number>>((groups, item) => {
      groups[item.category || "Other"] = (groups[item.category || "Other"] ?? 0) + 1;
      return groups;
    }, {});

    return Object.entries(counts).map(([name, count], index) => ({
      name,
      value: Math.round((count / Math.max(inventory.length, 1)) * 100),
      color: COLORS[index % COLORS.length],
    }));
  }, [inventory]);

  const forecastAccuracyData = useMemo(() => {
    const models = modelsQuery.data ?? [];
    return models.map((model) => ({
      model: model.name,
      accuracy: Number(model.accuracy ?? 0),
      mape: Number(model.mape ?? 0),
    }));
  }, [modelsQuery.data]);

  const demandSupplyData = useMemo(() => {
    return inventory.slice(0, 8).map((item) => ({
      product: item.name,
      demand: Number(item.metadata?.sold_30_days ?? item.threshold),
      supply: Number(item.stock ?? 0),
    }));
  }, [inventory]);

  const kpiCards = [
    { title: "Inventory Turnover", value: `${Number(inventoryTurnover).toFixed(1)}x`, change: "+live", trend: "up", icon: RefreshCw },
    { title: "Stock Accuracy", value: percent(stockAccuracy), change: `${lowStockItems} low`, trend: lowStockItems > 0 ? "down" : "up", icon: Target },
    { title: "Carrying Value", value: money(currentValue), change: "backend", trend: "up", icon: DollarSign },
    { title: "Forecast Accuracy", value: percent(Number(forecastAccuracy ?? 0)), change: "models", trend: "up", icon: AlertTriangle },
  ];

  const isLoading = statsQuery.isLoading || inventoryQuery.isLoading || modelsQuery.isLoading;

  if (isLoading) {
    return <CenteredLoader label="Loading analytics data..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Analytics Dashboard</h1>
          <p className="text-muted-foreground">Real-time insights from inventory, forecasting, and dashboard APIs</p>
        </div>
        <div className="flex gap-2">
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-40">
              <Calendar className="mr-2 h-4 w-4" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
              <SelectItem value="1y">Last year</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon;
          const showGreen = kpi.trend === "up";

          return (
            <Card key={kpi.title}>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                    <Icon className="h-6 w-6 text-primary" />
                  </div>
                  <div className={`flex items-center gap-1 text-sm ${showGreen ? "text-success" : "text-warning"}`}>
                    {showGreen ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                    {kpi.change}
                  </div>
                </div>
                <div className="mt-4">
                  <p className="text-2xl font-bold">{kpi.value}</p>
                  <p className="text-sm text-muted-foreground">{kpi.title}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="forecast">Forecast Accuracy</TabsTrigger>
          <TabsTrigger value="demand">Demand Analysis</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Inventory Value Trend</CardTitle>
                <CardDescription>Derived from current backend inventory value</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={inventoryTrendData}>
                      <defs>
                        <linearGradient id="valueGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                      <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                      <Tooltip />
                      <Area type="monotone" dataKey="value" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#valueGradient)" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Inventory by Category</CardTitle>
                <CardDescription>Stock distribution across backend categories</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px] flex items-center">
                  <ResponsiveContainer width="50%" height="100%">
                    <PieChart>
                      <Pie data={categoryData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={2} dataKey="value">
                        {categoryData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-3 flex-1">
                    {categoryData.map((cat) => (
                      <div key={cat.name} className="flex items-center gap-3">
                        <div className="h-3 w-3 rounded-full" style={{ backgroundColor: cat.color }} />
                        <div className="flex-1">
                          <div className="flex justify-between text-sm">
                            <span>{cat.name}</span>
                            <span className="font-medium">{cat.value}%</span>
                          </div>
                          <Progress value={cat.value} className="h-1.5 mt-1" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="forecast" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Forecast Accuracy</CardTitle>
                <CardDescription>Accuracy and MAPE from backend forecasting models</CardDescription>
              </CardHeader>
            <CardContent>
                {forecastAccuracyData.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Train AI models to display real model accuracy here.</p>
                ) : <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={forecastAccuracyData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="model" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                      <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                      <Tooltip />
                      <Line type="monotone" dataKey="accuracy" stroke="hsl(var(--success))" strokeWidth={2} />
                      <Line type="monotone" dataKey="mape" stroke="hsl(var(--warning))" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Model Performance</CardTitle>
                <CardDescription>Comparison of active forecasting models</CardDescription>
              </CardHeader>
              <CardContent>
                {forecastAccuracyData.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No trained AI model metrics are available yet.</p>
                ) : <div className="space-y-6">
                  {forecastAccuracyData.map((model) => (
                    <div className="space-y-2" key={model.model}>
                      <div className="flex justify-between text-sm">
                        <span>{model.model}</span>
                        <span className="font-medium">{model.accuracy}%</span>
                      </div>
                      <Progress value={model.accuracy} className="h-2" />
                    </div>
                  ))}
                </div>}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="demand" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Demand vs Supply Analysis</CardTitle>
              <CardDescription>Compares recent demand metadata against current stock</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[350px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={demandSupplyData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                    <YAxis dataKey="product" type="category" stroke="hsl(var(--muted-foreground))" fontSize={12} width={90} />
                    <Tooltip />
                    <Bar dataKey="demand" fill="hsl(var(--primary))" name="Demand" radius={[0, 4, 4, 0]} />
                    <Bar dataKey="supply" fill="hsl(var(--success))" name="Supply" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
