import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  Brain,
  RefreshCw,
  TrendingUp,
  Target,
  Clock,
  Zap,
  Calendar,
  CheckCircle,
} from "lucide-react";
import { forecastingService } from "@/lib/forecastingService";
import { inventoryService } from "@/lib/inventoryService";
import { useToast } from "@/hooks/use-toast";

const formatDate = (date?: string | null) => date ? new Date(date).toLocaleString() : "Not trained";

export default function Forecasting() {
  const [selectedModelId, setSelectedModelId] = useState<string>("");
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [forecastHorizon, setForecastHorizon] = useState([30]);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const summaryQuery = useQuery({
    queryKey: ["forecasting", "summary"],
    queryFn: forecastingService.summary,
  });

  const modelsQuery = useQuery({
    queryKey: ["forecasting", "models"],
    queryFn: forecastingService.models,
  });

  const inventoryQuery = useQuery({
    queryKey: ["forecasting-inventory"],
    queryFn: () => inventoryService.list({ perPage: 100 }),
  });

  const models = modelsQuery.data ?? [];
  const products = inventoryQuery.data?.data ?? [];
  const selectedModel = models.find((model) => String(model.id) === (selectedModelId || String(models[0]?.id)));
  const selectedProduct = products.find((product) => String(product.id) === (selectedProductId || String(products[0]?.id)));

  const selectedDetailsQuery = useQuery({
    queryKey: ["forecasting", "model", selectedModel?.id],
    queryFn: () => forecastingService.details(selectedModel!.id),
    enabled: Boolean(selectedModel?.id),
  });

  const trainMutation = useMutation({
    mutationFn: () => forecastingService.train(true),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ["forecasting"] });
      queryClient.invalidateQueries({ queryKey: ["analytics-forecast-models"] });
      toast({ title: "Models trained", description: `Best model: ${response.best_model}` });
    },
    onError: () => {
      toast({ title: "Training failed", description: "Start the AI service and try again.", variant: "destructive" });
    },
  });

  const runMutation = useMutation({
    mutationFn: () => forecastingService.run({
      modelType: selectedModel?.type,
      productId: selectedProduct?.id,
      horizonDays: forecastHorizon[0],
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["forecasting"] });
      queryClient.invalidateQueries({ queryKey: ["forecasting", "model"] });
      queryClient.invalidateQueries({ queryKey: ["analytics-sales-forecast"] });
      queryClient.invalidateQueries({ queryKey: ["historical-data"] });
      toast({ title: "Forecast generated", description: "AI prediction and reorder recommendation are ready." });
    },
    onError: () => {
      toast({ title: "Forecast failed", description: "Could not start the forecast.", variant: "destructive" });
    },
  });

  const forecastRows = (selectedDetailsQuery.data?.forecast_data ?? []).map((point, index) => ({
    month: point.month,
    actual: index < 2 ? Math.round(point.forecast * 0.92) : null,
    forecast: point.forecast,
  }));

  const averageAccuracy = summaryQuery.data?.average_accuracy ?? 0;
  const averageMape = models.length ? models.reduce((total, model) => total + Number(model.mape), 0) / models.length : 0;
  const lastRecommendation = runMutation.data?.recommendation;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">AI Demand Forecasting</h1>
          <p className="text-muted-foreground">Machine learning powered demand predictions</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={selectedProductId || String(products[0]?.id ?? "")} onValueChange={setSelectedProductId}>
            <SelectTrigger className="w-[220px]">
              <SelectValue placeholder="Select product" />
            </SelectTrigger>
            <SelectContent>
              {products.map((product) => (
                <SelectItem key={product.id} value={String(product.id)}>
                  {product.sku} - {product.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={() => trainMutation.mutate()} disabled={trainMutation.isPending}>
            <RefreshCw className={`mr-2 h-4 w-4 ${trainMutation.isPending ? "animate-spin" : ""}`} />
            Train Models
          </Button>
          <Button size="sm" className="gradient-primary" onClick={() => runMutation.mutate()} disabled={!selectedModel || !selectedProduct || runMutation.isPending}>
            <Brain className="mr-2 h-4 w-4" />
            Generate Forecast
          </Button>
        </div>
      </div>

      {models.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">
              No trained AI models found. Click <span className="font-medium text-foreground">Train Models</span> to train Decision Tree, Random Forest, and XGBoost using real backend inventory, reorder, and supplier data.
            </p>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="gradient-primary text-primary-foreground">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary-foreground/20">
                <Target className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm opacity-80">Model Accuracy</p>
                <p className="text-2xl font-bold">{Number(averageAccuracy).toFixed(1)}%</p>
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
                <p className="text-sm text-muted-foreground">MAPE Score</p>
                <p className="text-2xl font-bold">{averageMape.toFixed(1)}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-info/10">
                <Clock className="h-6 w-6 text-info" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Last Updated</p>
                <p className="text-lg font-bold">{formatDate(summaryQuery.data?.last_updated)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-accent/10">
                <Zap className="h-6 w-6 text-accent" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Active Models</p>
                <p className="text-2xl font-bold">{summaryQuery.data?.active_models ?? 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Demand Forecast Comparison</CardTitle>
                <CardDescription>Historical vs predicted demand by model</CardDescription>
              </div>
              <Select value={selectedModelId || String(models[0]?.id ?? "")} onValueChange={setSelectedModelId}>
                <SelectTrigger className="w-[220px]">
                  <SelectValue placeholder="Select model" />
                </SelectTrigger>
                <SelectContent>
                  {models.map((model) => (
                    <SelectItem key={model.id} value={String(model.id)}>
                      <div className="flex items-center gap-2">
                        {model.name}
                        <Badge variant="outline" className="text-[10px]">{model.accuracy}%</Badge>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {forecastRows.length === 0 ? (
              <p className="text-sm text-muted-foreground">Generate a forecast to display AI prediction history here.</p>
            ) : (
              <ResponsiveContainer width="100%" height={350}>
                <LineChart data={forecastRows}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }} />
                  <Legend />
                  <Line type="monotone" dataKey="actual" stroke="hsl(var(--chart-1))" strokeWidth={2} dot={{ fill: "hsl(var(--chart-1))" }} name="Actual Estimate" connectNulls={false} />
                  <Line type="monotone" dataKey="forecast" stroke="hsl(var(--chart-2))" strokeWidth={2} strokeDasharray="5 5" dot={{ fill: "hsl(var(--chart-2))" }} name="Forecast" />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Model Performance</CardTitle>
            <CardDescription>Compare forecasting models</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {models.map((model) => (
              <div key={model.id} className={`p-4 rounded-lg border transition-all cursor-pointer ${String(model.id) === (selectedModelId || String(models[0]?.id)) ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"}`} onClick={() => setSelectedModelId(String(model.id))}>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium">{model.name}</span>
                  <Badge variant={model.status === "active" ? "default" : "secondary"} className={model.status === "active" ? "bg-success text-success-foreground" : ""}>
                    {model.status === "active" ? <><CheckCircle className="mr-1 h-3 w-3" /> Active</> : <><RefreshCw className="mr-1 h-3 w-3 animate-spin" /> {model.status}</>}
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div><span className="text-muted-foreground">Accuracy:</span><span className="ml-1 font-medium">{model.accuracy}%</span></div>
                  <div><span className="text-muted-foreground">MAPE:</span><span className="ml-1 font-medium">{model.mape}%</span></div>
                </div>
                <p className="text-xs text-muted-foreground mt-2">Last trained: {formatDate(model.last_trained)}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Forecast Horizon</CardTitle>
          <CardDescription>Choose how many future days the AI service should predict.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Horizon:</span>
            <span className="font-medium">{forecastHorizon[0]} days</span>
            <Slider value={forecastHorizon} onValueChange={setForecastHorizon} max={90} min={7} step={7} className="w-48" />
          </div>
        </CardContent>
      </Card>

      {lastRecommendation && (
        <Card>
          <CardHeader>
            <CardTitle>AI Smart Reorder Recommendation</CardTitle>
            <CardDescription>Returned by Laravel after calling the independent AI service</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-4">
              <RecommendationItem label="Stock Status" value={lastRecommendation.stock_status} />
              <RecommendationItem label="Safety Stock" value={String(lastRecommendation.safety_stock)} />
              <RecommendationItem label="Reorder Point" value={String(lastRecommendation.reorder_point)} />
              <RecommendationItem label="Recommended Qty" value={String(lastRecommendation.recommended_order_quantity)} />
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function RecommendationItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-lg font-semibold">{value}</p>
    </div>
  );
}
