import { cn } from "@/lib/utils";
import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  Brain,
  RefreshCw,
  Users,
  BarChart3,
  FileText,
  Shield,
  History,
  Bell,
  ChevronLeft,
  ChevronRight,
  Boxes,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useAuth } from "@/lib/AuthContext";
import { ROLES, RoleId, canAccessRole } from "@/lib/roles";

const navigationItems = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard, roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPPLIER] },
  { name: "Inventory", href: "/inventory", icon: Package, roles: [ROLES.ADMIN, ROLES.MANAGER] },
  { name: "AI Forecasting", href: "/forecasting", icon: Brain, roles: [ROLES.ADMIN, ROLES.MANAGER] },
  { name: "Reordering", href: "/reordering", icon: RefreshCw, roles: [ROLES.ADMIN, ROLES.MANAGER] },
  { name: "Suppliers", href: "/suppliers", icon: Users, roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPPLIER] },
  { name: "Analytics", href: "/analytics", icon: BarChart3, roles: [ROLES.ADMIN, ROLES.MANAGER] },
  { name: "Reports", href: "/reports", icon: FileText, roles: [ROLES.ADMIN, ROLES.MANAGER] },
  { name: "Users & Access", href: "/users", icon: Shield, roles: [ROLES.ADMIN] },
  { name: "Historical Data", href: "/historical", icon: History, roles: [ROLES.ADMIN, ROLES.MANAGER] },
  { name: "Alerts", href: "/alerts", icon: Bell, roles: [ROLES.ADMIN, ROLES.MANAGER] },
];

export function AppSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const { user } = useAuth();

  const itemsToDisplay = navigationItems.filter((item) =>
    canAccessRole(user?.role_id, item.roles as RoleId[])
  );

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 h-screen bg-sidebar border-r border-sidebar-border transition-all duration-300 ease-in-out",
        collapsed ? "w-16" : "w-64"
      )}
    >
      {/* Logo */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-sidebar-border">
        <div className={cn("flex items-center gap-3 overflow-hidden", collapsed && "justify-center")}>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg gradient-primary shadow-glow">
            <Boxes className="h-5 w-5 text-primary-foreground" />
          </div>
          {!collapsed && (
            <div className="flex flex-col animate-fade-in">
              <span className="font-semibold text-sidebar-accent-foreground text-sm">InventoryAI</span>
              <span className="text-[10px] text-sidebar-foreground">Smart Management</span>
            </div>
          )}
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCollapsed(!collapsed)}
          className="h-8 w-8 text-sidebar-foreground hover:text-sidebar-accent-foreground hover:bg-sidebar-accent"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </Button>
      </div>

      {/* Navigation */}
      <nav className="flex flex-col gap-1 p-2 mt-2">
        {itemsToDisplay.map((item) => {
          const isActive = location.pathname === item.href;
          const Icon = item.icon;
          
          const linkContent = (
            <NavLink
              key={item.name}
              to={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                isActive
                  ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-glow"
                  : "text-sidebar-foreground",
                collapsed && "justify-center px-2"
              )}
            >
              <Icon className={cn("h-5 w-5 flex-shrink-0", isActive && "animate-pulse-slow")} />
              {!collapsed && <span className="animate-fade-in">{item.name}</span>}
            </NavLink>
          );

          if (collapsed) {
            return (
              <Tooltip key={item.name} delayDuration={0}>
                <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
                <TooltipContent side="right" className="font-medium">
                  {item.name}
                </TooltipContent>
              </Tooltip>
            );
          }

          return linkContent;
        })}
      </nav>

      {/* Footer */}
      {!collapsed && (
        <div className="absolute bottom-4 left-4 right-4">
          <div className="rounded-lg bg-sidebar-accent p-3 animate-fade-in">
            <div className="flex items-center gap-2 mb-2">
              <div className="h-2 w-2 rounded-full bg-success animate-pulse" />
              <span className="text-xs font-medium text-sidebar-accent-foreground">System Healthy</span>
            </div>
            <p className="text-[10px] text-sidebar-foreground">All services running smoothly</p>
          </div>
        </div>
      )}
    </aside>
  );
}
