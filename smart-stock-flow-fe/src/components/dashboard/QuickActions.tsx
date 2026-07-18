import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Plus, 
  Upload, 
  RefreshCw, 
  FileDown, 
  Brain,
  ShoppingCart,
  BarChart3,
  Settings
} from "lucide-react";
import { Link } from "react-router-dom";
import { ROLES, RoleId, canAccessRole } from "@/lib/roles";

const actions = [
  { icon: Plus, label: "Add Product", description: "Create new inventory item", href: "/inventory", roles: [ROLES.ADMIN, ROLES.MANAGER] },
  { icon: Upload, label: "Bulk Import", description: "Import CSV/Excel data", href: "/inventory", roles: [ROLES.ADMIN, ROLES.MANAGER] },
  { icon: Brain, label: "Run Forecast", description: "Trigger AI prediction", href: "/forecasting", roles: [ROLES.ADMIN, ROLES.MANAGER] },
  { icon: ShoppingCart, label: "Open POS", description: "Sell products now", href: "/pos", roles: [ROLES.ADMIN, ROLES.MANAGER] },
  { icon: RefreshCw, label: "Create Order", description: "New purchase order", href: "/reordering", roles: [ROLES.ADMIN, ROLES.MANAGER] },
  { icon: FileDown, label: "Export Report", description: "Download analytics", href: "/reports", roles: [ROLES.ADMIN, ROLES.MANAGER] },
];

export function QuickActions({ roleId }: { roleId?: number }) {
  const visibleActions = actions.filter((action) => canAccessRole(roleId, action.roles as RoleId[]));

  if (visibleActions.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Quick Actions</CardTitle>
        <CardDescription>Common tasks and shortcuts</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3">
          {visibleActions.map((action) => {
            const Icon = action.icon;
            return (
              <Button
                key={action.label}
                asChild
                variant="outline"
                className="h-auto flex-col items-start gap-2 p-4 hover:bg-primary/5 hover:border-primary/30 transition-all group"
              >
                <Link to={action.href}>
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="text-left">
                    <p className="font-medium text-sm">{action.label}</p>
                    <p className="text-xs text-muted-foreground">{action.description}</p>
                  </div>
                </Link>
              </Button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
