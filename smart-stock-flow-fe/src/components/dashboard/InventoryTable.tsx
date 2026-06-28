import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

interface InventoryRow {
  id: number;
  sku: string;
  name: string;
  category: string;
  stock: number;
  threshold: number;
}

const getStatus = (stock: number, threshold: number) => {
  const ratio = threshold > 0 ? stock / threshold : 1;
  if (ratio <= 0.5) return "critical";
  if (ratio <= 1) return "low";
  return "optimal";
};

const getStatusBadge = (status: string) => {
  switch (status) {
    case "critical":
      return <Badge variant="destructive" className="font-medium">Critical</Badge>;
    case "low":
      return <Badge className="bg-warning text-warning-foreground font-medium">Low Stock</Badge>;
    case "optimal":
      return <Badge className="bg-success text-success-foreground font-medium">Optimal</Badge>;
    default:
      return <Badge variant="secondary">{status}</Badge>;
  }
};

export function InventoryTable({ items }: { items: InventoryRow[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Inventory Overview</CardTitle>
        <CardDescription>Real-time stock levels and status</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>SKU</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Category</TableHead>
              <TableHead className="text-center">Stock Level</TableHead>
              <TableHead className="text-right">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => {
              const status = getStatus(item.stock, item.threshold);

              return (
                <TableRow key={item.id} className="hover:bg-muted/50 transition-colors">
                  <TableCell className="font-mono text-sm text-muted-foreground">{item.sku}</TableCell>
                  <TableCell className="font-medium">{item.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-normal">{item.category}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Progress
                        value={Math.min((item.stock / Math.max(item.threshold * 2, 1)) * 100, 100)}
                        className={cn(
                          "h-2 w-20",
                          status === "critical" && "[&>div]:bg-destructive",
                          status === "low" && "[&>div]:bg-warning",
                          status === "optimal" && "[&>div]:bg-success"
                        )}
                      />
                      <span className="text-sm font-medium w-12 text-right">{item.stock}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">{getStatusBadge(status)}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
