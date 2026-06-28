import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertTriangle, Bell, Check, CheckCircle, Filter, Mail, Package, Search, Smartphone, TrendingDown, TrendingUp, Truck, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { alertService, type AlertItem, type NotificationRule } from "@/lib/alertService";
import { useAuth } from "@/lib/AuthContext";
import { ROLES } from "@/lib/roles";

const getAlertStyles = (type: string) => {
  switch (type) {
    case "critical":
      return { bg: "bg-destructive/10", icon: "text-destructive" };
    case "warning":
      return { bg: "bg-warning/10", icon: "text-warning" };
    case "info":
      return { bg: "bg-info/10", icon: "text-info" };
    case "success":
      return { bg: "bg-success/10", icon: "text-success" };
    default:
      return { bg: "bg-muted", icon: "text-muted-foreground" };
  }
};

const getAlertIcon = (alert: AlertItem) => {
  if (alert.category === "inventory") return Package;
  if (alert.category === "suppliers") return Truck;
  if (alert.category === "forecast") return alert.type === "success" ? TrendingUp : TrendingDown;
  if (alert.type === "critical") return AlertTriangle;
  if (alert.type === "success") return CheckCircle;
  return Bell;
};

const timeLabel = (value: string) => new Date(value).toLocaleString();

export default function Alerts() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAlert, setSelectedAlert] = useState<AlertItem | null>(null);

  const canManageAlerts = user?.role_id === ROLES.ADMIN || user?.role_id === ROLES.MANAGER;
  const canManageNotificationRules = user?.role_id === ROLES.ADMIN;
  const readFilter = filter === "unread" ? "false" : "all";
  const categoryFilter = filter === "unread" ? "all" : filter;

  const alertsQuery = useQuery({
    queryKey: ["alerts", categoryFilter, readFilter],
    queryFn: () => alertService.list({ category: categoryFilter, read: readFilter, perPage: 50 }),
  });

  const unreadQuery = useQuery({
    queryKey: ["alerts-unread-count"],
    queryFn: alertService.unreadCount,
  });

  const rulesQuery = useQuery({
    queryKey: ["notification-rules"],
    queryFn: alertService.notificationRules,
    enabled: canManageNotificationRules,
  });

  const markReadMutation = useMutation({
    mutationFn: alertService.markRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
      queryClient.invalidateQueries({ queryKey: ["alerts-unread-count"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard", "alerts"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard", "stats"] });
    },
    onError: () => toast.error("Failed to mark alert as read"),
  });

  const ruleMutation = useMutation({
    mutationFn: ({ rule, enabled }: { rule: NotificationRule; enabled: boolean }) => alertService.updateRule(rule.id, { ...rule, enabled }),
    onSuccess: () => {
      toast.success("Notification rule updated");
      queryClient.invalidateQueries({ queryKey: ["notification-rules"] });
    },
    onError: () => toast.error("Failed to update rule"),
  });

  const alerts = alertsQuery.data?.data ?? [];
  const filteredAlerts = useMemo(() => {
    const searchText = searchQuery.toLowerCase();
    return alerts.filter((alert) => alert.title.toLowerCase().includes(searchText) || alert.message.toLowerCase().includes(searchText));
  }, [alerts, searchQuery]);

  const unreadCount = unreadQuery.data?.count ?? alerts.filter((alert) => !alert.read).length;
  const criticalCount = alerts.filter((alert) => alert.type === "critical").length;
  const warningCount = alerts.filter((alert) => alert.type === "warning").length;
  const resolvedToday = alerts.filter((alert) => alert.resolved_at && new Date(alert.resolved_at).toDateString() === new Date().toDateString()).length;

  const markAllRead = () => {
    alerts.filter((alert) => !alert.read).forEach((alert) => markReadMutation.mutate(alert.id));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Alert & Notification Center</h1>
          <p className="text-muted-foreground">Manage alerts and notification preferences</p>
        </div>
        {canManageAlerts && (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={markAllRead} disabled={unreadCount === 0}>
              <Check className="mr-2 h-4 w-4" />
              Mark All Read
            </Button>
          </div>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-destructive/10">
                <AlertTriangle className="h-6 w-6 text-destructive" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Critical</p>
                <p className="text-2xl font-bold">{criticalCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-warning/10">
                <Bell className="h-6 w-6 text-warning" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Warnings</p>
                <p className="text-2xl font-bold">{warningCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <Bell className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Unread</p>
                <p className="text-2xl font-bold">{unreadCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-success/10">
                <CheckCircle className="h-6 w-6 text-success" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Resolved Today</p>
                <p className="text-2xl font-bold">{resolvedToday}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="alerts" className="space-y-6">
        <TabsList>
          <TabsTrigger value="alerts" className="gap-2">
            <Bell className="h-4 w-4" />
            Alerts
            {unreadCount > 0 && (
              <Badge className="h-5 w-5 rounded-full p-0 text-[10px] gradient-primary border-0">
                {unreadCount}
              </Badge>
            )}
          </TabsTrigger>
          {canManageNotificationRules && (
            <TabsTrigger value="settings" className="gap-2">
              <Bell className="h-4 w-4" />
              Notification Rules
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="alerts" className="space-y-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-4">
                  <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input placeholder="Search alerts..." value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} className="pl-10" />
                  </div>
                  <Select value={filter} onValueChange={setFilter}>
                    <SelectTrigger className="w-[180px]">
                      <Filter className="mr-2 h-4 w-4" />
                      <SelectValue placeholder="Filter" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Alerts</SelectItem>
                      <SelectItem value="unread">Unread Only</SelectItem>
                      <SelectItem value="inventory">Inventory</SelectItem>
                      <SelectItem value="forecast">Forecast</SelectItem>
                      <SelectItem value="orders">Orders</SelectItem>
                      <SelectItem value="suppliers">Suppliers</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <p className="text-sm text-muted-foreground">Showing {filteredAlerts.length} alerts</p>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-3">
            {filteredAlerts.map((alert) => {
              const styles = getAlertStyles(alert.type);
              const Icon = getAlertIcon(alert);

              return (
                <Card
                  key={alert.id}
                  className={cn(
                    "transition-all hover:shadow-md",
                    !alert.read && "border-l-4",
                    !alert.read && alert.type === "critical" && "border-l-destructive",
                    !alert.read && alert.type === "warning" && "border-l-warning",
                    !alert.read && alert.type === "info" && "border-l-info",
                    !alert.read && alert.type === "success" && "border-l-success"
                  )}
                >
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-4">
                      <div className={cn("p-2 rounded-lg", styles.bg)}>
                        <Icon className={cn("h-5 w-5", styles.icon)} />
                      </div>
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <h4 className="font-semibold">{alert.title}</h4>
                            {!alert.read && <div className="h-2 w-2 rounded-full bg-primary" />}
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-xs capitalize">{alert.category}</Badge>
                            {canManageAlerts && !alert.read && (
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => markReadMutation.mutate(alert.id)}>
                                <X className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </div>
                        <p className="text-sm text-muted-foreground">{alert.message}</p>
                        <div className="flex items-center justify-between pt-2">
                          <span className="text-xs text-muted-foreground">{timeLabel(alert.created_at)}</span>
                          {canManageAlerts && (
                            <div className="flex items-center gap-2">
                              <Button size="sm" variant="outline" className="h-7" onClick={() => setSelectedAlert(alert)}>View Details</Button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {canManageNotificationRules && (
          <TabsContent value="settings" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Notification Rules</CardTitle>
                <CardDescription>Configure which alerts users receive and how</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {(rulesQuery.data ?? []).map((rule) => (
                  <div key={rule.id} className="flex items-center justify-between p-4 rounded-lg border">
                    <div className="flex items-center gap-4">
                      <Switch checked={rule.enabled} onCheckedChange={(enabled) => ruleMutation.mutate({ rule, enabled })} />
                      <div>
                        <p className="font-medium">{rule.name}</p>
                        <p className="text-sm text-muted-foreground">{rule.description}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {rule.channels.includes("email") && (
                        <Badge variant="outline" className="gap-1">
                          <Mail className="h-3 w-3" /> Email
                        </Badge>
                      )}
                      {rule.channels.includes("sms") && (
                        <Badge variant="outline" className="gap-1">
                          <Smartphone className="h-3 w-3" /> SMS
                        </Badge>
                      )}
                      {rule.channels.includes("app") && (
                        <Badge variant="outline" className="gap-1">
                          <Bell className="h-3 w-3" /> App
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      <Dialog open={!!selectedAlert} onOpenChange={(open) => !open && setSelectedAlert(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedAlert?.title}</DialogTitle>
            <DialogDescription>Alert details and backend metadata</DialogDescription>
          </DialogHeader>
          {selectedAlert && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">{selectedAlert.message}</p>
              <div className="grid gap-3 md:grid-cols-2">
                <AlertDetail label="Category" value={selectedAlert.category} />
                <AlertDetail label="Type" value={selectedAlert.type} />
                <AlertDetail label="Status" value={selectedAlert.read ? "Read" : "Unread"} />
                <AlertDetail label="Created" value={timeLabel(selectedAlert.created_at)} />
              </div>
              {selectedAlert.data && (
                <pre className="max-h-48 overflow-auto rounded-lg bg-muted p-3 text-xs">
                  {JSON.stringify(selectedAlert.data, null, 2)}
                </pre>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AlertDetail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm font-medium capitalize">{value}</p>
    </div>
  );
}
