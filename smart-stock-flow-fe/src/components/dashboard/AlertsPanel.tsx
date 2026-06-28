import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, TrendingDown, Package, Truck, CheckCircle, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { alertService } from "@/lib/alertService";
import { toast } from "sonner";

interface AlertItem {
  id: number;
  title: string;
  message: string;
  type: "critical" | "warning" | "info" | "success";
  category: string;
  created_at: string;
}

const getAlertStyles = (type: string) => {
  switch (type) {
    case "critical":
      return {
        bg: "bg-destructive/10",
        border: "border-destructive/20",
        icon: "text-destructive",
        badge: "bg-destructive text-destructive-foreground",
      };
    case "warning":
      return {
        bg: "bg-warning/10",
        border: "border-warning/20",
        icon: "text-warning",
        badge: "bg-warning text-warning-foreground",
      };
    case "info":
      return {
        bg: "bg-info/10",
        border: "border-info/20",
        icon: "text-info",
        badge: "bg-info text-info-foreground",
      };
    case "success":
      return {
        bg: "bg-success/10",
        border: "border-success/20",
        icon: "text-success",
        badge: "bg-success text-success-foreground",
      };
    default:
      return {
        bg: "bg-muted",
        border: "border-border",
        icon: "text-muted-foreground",
        badge: "bg-muted text-muted-foreground",
      };
  }
};

const getAlertIcon = (type: AlertItem["type"]) => {
  switch (type) {
    case "critical":
      return AlertTriangle;
    case "warning":
      return TrendingDown;
    case "success":
      return Truck;
    default:
      return Package;
  }
};

const getActionLabel = (category: string) => {
  switch (category) {
    case "inventory":
      return "View Stock";
    case "forecast":
      return "Review Forecast";
    case "orders":
      return "Track Order";
    default:
      return "View Details";
  }
};

const formatTime = (date: string) => new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(
  Math.max(Math.round((new Date(date).getTime() - Date.now()) / 60000), -1440),
  "minute"
);

export function AlertsPanel({ alerts, canTakeAction }: { alerts: AlertItem[]; canTakeAction: boolean }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const markReadMutation = useMutation({
    mutationFn: alertService.markRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dashboard", "alerts"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard", "stats"] });
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
    },
    onError: () => toast.error("Failed to dismiss alert"),
  });

  const handleAction = (category: string) => {
    switch (category) {
      case "inventory":
        navigate("/inventory");
        break;
      case "forecast":
        navigate("/forecasting");
        break;
      case "orders":
        navigate("/reordering");
        break;
      default:
        navigate("/alerts");
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg">Active Alerts</CardTitle>
            <CardDescription>Real-time notifications and warnings</CardDescription>
          </div>
          <Badge variant="secondary" className="text-xs">{alerts.length} Active</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {alerts.map((alert) => {
          const styles = getAlertStyles(alert.type);
          const Icon = getAlertIcon(alert.type);
          
          return (
            <div
              key={alert.id}
              className={cn(
                "relative rounded-lg border p-4 transition-all hover:shadow-md",
                styles.bg,
                styles.border
              )}
            >
              <div className="flex items-start gap-3">
                <div className={cn("mt-0.5", styles.icon)}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-sm">{alert.title}</h4>
                    {canTakeAction && (
                      <Button variant="ghost" size="icon" className="h-6 w-6 -mr-2" onClick={() => markReadMutation.mutate(alert.id)}>
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">{alert.message}</p>
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-xs text-muted-foreground">{formatTime(alert.created_at)}</span>
                    {canTakeAction && (
                      <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => handleAction(alert.category)}>
                        {getActionLabel(alert.category)}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
