import { useQuery } from "@tanstack/react-query";
import { Bell, Search, User, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/AuthContext";
import { useNavigate } from "react-router-dom";
import { alertService, type AlertItem } from "@/lib/alertService";
import { ROLES } from "@/lib/roles";

const alertTimeLabel = (value: string) => new Date(value).toLocaleString();

const alertDotClass = (alert: AlertItem) => {
  if (alert.type === "critical") return "bg-destructive";
  if (alert.type === "warning") return "bg-warning";
  if (alert.type === "success") return "bg-success";
  return "bg-primary";
};

export function TopBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const roleName = user?.role_id === 1 ? "Admin" : user?.role_id === 2 ? "Manager" : user?.role_id === 3 ? "Supplier" : "User";
  const canViewAlerts = user?.role_id === ROLES.ADMIN || user?.role_id === ROLES.MANAGER;

  const alertsQuery = useQuery({
    queryKey: ["topbar-alerts"],
    queryFn: () => alertService.list({ read: "false", perPage: 5 }),
    enabled: canViewAlerts,
  });

  const unreadQuery = useQuery({
    queryKey: ["alerts-unread-count"],
    queryFn: alertService.unreadCount,
    enabled: canViewAlerts,
  });

  const notifications = alertsQuery.data?.data ?? [];
  const unreadCount = unreadQuery.data?.count ?? notifications.length;

  const handleSignOut = async () => {
    try {
      await logout();
      navigate("/login");
    } catch (error) {
      console.error("Sign out error:", error);
      // Even if logout fails, clear local state and redirect
      navigate("/login");
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/80 backdrop-blur-xl px-6">
      {/* Search */}
      <div className="relative w-full max-w-md">
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2">
        {canViewAlerts && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="relative">
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <Badge className="absolute -right-1 -top-1 h-5 min-w-5 rounded-full px-1 flex items-center justify-center text-[10px] gradient-warning text-warning-foreground border-0">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </Badge>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
              <DropdownMenuLabel className="flex items-center justify-between">
                Notifications
                <Badge variant="secondary" className="text-xs">{unreadCount} new</Badge>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <div className="max-h-[300px] overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-3 text-sm text-muted-foreground">No unread notifications.</div>
                ) : (
                  notifications.map((alert) => (
                    <DropdownMenuItem key={alert.id} className="flex flex-col items-start gap-1 p-3 cursor-pointer" onSelect={() => navigate("/alerts")}>
                      <div className="flex items-center gap-2">
                        <div className={`h-2 w-2 rounded-full ${alertDotClass(alert)}`} />
                        <span className="font-medium text-sm">{alert.title}</span>
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2">{alert.message}</p>
                      <span className="text-[10px] text-muted-foreground">{alertTimeLabel(alert.created_at)}</span>
                    </DropdownMenuItem>
                  ))
                )}
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-center text-sm text-primary cursor-pointer justify-center" onSelect={() => navigate("/alerts")}>
                View all notifications
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        {/* User Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="flex items-center gap-2 pl-2 pr-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full gradient-primary">
                <User className="h-4 w-4 text-primary-foreground" />
              </div>
              <div className="flex flex-col items-start">
                <span className="text-sm font-medium">{user?.name || "User"}</span>
                <span className="text-[10px] text-muted-foreground">{roleName}</span>
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>My Account</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {/* <DropdownMenuItem>Profile</DropdownMenuItem>
            <DropdownMenuItem>Billing</DropdownMenuItem> */}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-destructive cursor-pointer"
              onClick={handleSignOut}
            >
              <LogOut className="h-4 w-4 mr-2" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
