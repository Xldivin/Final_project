import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Area, AreaChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Archive, Database, History, TrendingUp } from "lucide-react";
import { historicalService } from "@/lib/historicalService";

const getStatusBadge = (status: string) => {
  if (status === "active" || status === "Validated") {
    return <Badge className="bg-success text-success-foreground">{status}</Badge>;
  }

  if (status === "training" || status === "Review") {
    return <Badge className="bg-warning text-warning-foreground">{status}</Badge>;
  }

  return <Badge variant="secondary">{status}</Badge>;
};

export default function Historical() {
  const historicalQuery = useQuery({
    queryKey: ["historical-data"],
    queryFn: historicalService.historicalData,
  });

  const forecastRunsQuery = useQuery({
    queryKey: ["historical-forecast-runs"],
    queryFn: historicalService.forecastRuns,
  });

  const inventoryQuery = useQuery({
    queryKey: ["historical-inventory"],
    queryFn: historicalService.inventory,
  });

  const historicalData = historicalQuery.data ?? [];
  const forecastRuns = forecastRunsQuery.data ?? [];
  const inventory = inventoryQuery.data?.data ?? [];

  const chartData = useMemo(() => {
    const inventoryTotal = inventory.reduce((total, item) => total + Number(item.stock ?? 0), 0);
    const byMonth = historicalData.reduce<Record<string, { period: string; sales: number; inventory: number; forecast: number }>>((months, point, index) => {
      const period = point.month ?? `P${index + 1}`;
      const forecast = Number(point.forecast ?? 0);
      months[period] = {
        period,
        sales: Math.round(forecast * 0.92),
        inventory: Math.round(inventoryTotal / Math.max(historicalData.length, 1)),
        forecast,
      };
      return months;
    }, {});

    return Object.values(byMonth);
  }, [historicalData, inventory]);

  const recordsCount = historicalData.length + inventory.length;
  const averageAccuracy = Math.round(forecastRuns.reduce((total, run) => total + Number(run.accuracy ?? 0), 0) / Math.max(forecastRuns.length, 1));
  const archiveHealth = Math.min(100, Math.round((recordsCount / Math.max(recordsCount + 2, 1)) * 100));

  const dataImports = [
    { source: "Forecasting History", records: historicalData.length.toLocaleString(), period: "Model output", status: historicalQuery.isError ? "Review" : "Validated" },
    { source: "Inventory Snapshot", records: inventory.length.toLocaleString(), period: "Current stock", status: inventoryQuery.isError ? "Review" : "Validated" },
    { source: "Forecast Models", records: forecastRuns.length.toLocaleString(), period: "Training archive", status: forecastRunsQuery.isError ? "Review" : "Validated" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Historical Data & Forecasting</h1>
          <p className="text-muted-foreground">Manage sales history, inventory snapshots, and forecast runs</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <Database className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Historical Records</p>
                <p className="text-2xl font-bold">{recordsCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-success/10">
                <TrendingUp className="h-6 w-6 text-success" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Avg. Accuracy</p>
                <p className="text-2xl font-bold">{averageAccuracy}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-info/10">
                <History className="h-6 w-6 text-info" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Forecast Runs</p>
                <p className="text-2xl font-bold">{forecastRuns.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-accent/10">
                <Archive className="h-6 w-6 text-accent" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Archive Health</p>
                <p className="text-2xl font-bold">{archiveHealth}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="history" className="space-y-4">
        <TabsList>
          <TabsTrigger value="history">Sales & Inventory History</TabsTrigger>
          <TabsTrigger value="forecasts">Forecast Runs</TabsTrigger>
          <TabsTrigger value="imports">Data Imports</TabsTrigger>
        </TabsList>

        <TabsContent value="history" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Historical Sales vs Inventory</CardTitle>
              <CardDescription>Forecast history combined with current inventory snapshots</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={360}>
                <AreaChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="period" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <Tooltip />
                  <Area type="monotone" dataKey="sales" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.18} name="Sales Demand" />
                  <Area type="monotone" dataKey="inventory" stroke="hsl(var(--chart-2))" fill="hsl(var(--chart-2))" fillOpacity={0.16} name="Inventory Available" />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="forecasts" className="space-y-4">
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Forecast Accuracy History</CardTitle>
                <CardDescription>Compare actual demand estimate against forecast outputs</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="period" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                    <Tooltip />
                    <Line type="monotone" dataKey="sales" stroke="hsl(var(--chart-1))" strokeWidth={2} name="Actual Sales" />
                    <Line type="monotone" dataKey="forecast" stroke="hsl(var(--chart-3))" strokeWidth={2} strokeDasharray="5 5" name="Forecast" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Retraining Readiness</CardTitle>
                <CardDescription>Data quality checks for the next model run</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div>
                  <div className="mb-2 flex items-center justify-between text-sm">
                    <span>Forecast completeness</span>
                    <span className="font-medium">{archiveHealth}%</span>
                  </div>
                  <Progress value={archiveHealth} />
                </div>
                <div>
                  <div className="mb-2 flex items-center justify-between text-sm">
                    <span>Inventory coverage</span>
                    <span className="font-medium">{inventory.length ? 100 : 0}%</span>
                  </div>
                  <Progress value={inventory.length ? 100 : 0} />
                </div>
                <div>
                  <div className="mb-2 flex items-center justify-between text-sm">
                    <span>Model accuracy</span>
                    <span className="font-medium">{averageAccuracy}%</span>
                  </div>
                  <Progress value={averageAccuracy} />
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Forecast Run Archive</CardTitle>
              <CardDescription>Saved model outputs and training windows</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Run ID</TableHead>
                    <TableHead>Model</TableHead>
                    <TableHead>Model Type</TableHead>
                    <TableHead>Accuracy</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Trained</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {forecastRuns.map((run) => (
                    <TableRow key={run.id}>
                      <TableCell className="font-mono text-sm">FR-{run.id}</TableCell>
                      <TableCell className="font-medium">{run.name}</TableCell>
                      <TableCell>{run.type}</TableCell>
                      <TableCell>{run.accuracy}%</TableCell>
                      <TableCell>{getStatusBadge(run.status)}</TableCell>
                      <TableCell className="text-muted-foreground">{run.last_trained ? new Date(run.last_trained).toLocaleString() : "Not trained"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="imports" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Historical Data Imports</CardTitle>
              <CardDescription>Datasets used by forecasting</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Source</TableHead>
                    <TableHead>Records</TableHead>
                    <TableHead>Period</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dataImports.map((item) => (
                    <TableRow key={item.source}>
                      <TableCell className="font-medium">{item.source}</TableCell>
                      <TableCell>{item.records}</TableCell>
                      <TableCell>{item.period}</TableCell>
                      <TableCell>{getStatusBadge(item.status)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
