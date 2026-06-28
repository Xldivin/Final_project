import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Star, TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface SupplierRow {
  id: number;
  name: string;
  on_time_delivery: number;
  quality_score: number;
  rating: number;
  total_orders: number;
}

const getCostGrade = (rating: number) => {
  if (rating >= 4.7) return "A";
  if (rating >= 4.4) return "B+";
  if (rating >= 4.0) return "B";
  return "C";
};

export function SupplierPerformance({ suppliers }: { suppliers: SupplierRow[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Supplier Performance</CardTitle>
        <CardDescription>Top supplier metrics and scores</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {suppliers.map((supplier, index) => (
          <div key={supplier.name} className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                  {index + 1}
                </div>
                <div>
                  <p className="font-medium text-sm">{supplier.name}</p>
                  <p className="text-xs text-muted-foreground">{supplier.total_orders} orders</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-xs font-normal">
                  Cost: {getCostGrade(supplier.rating)}
                </Badge>
                {supplier.rating >= 4.4 ? (
                  <TrendingUp className="h-4 w-4 text-success" />
                ) : (
                  <TrendingDown className="h-4 w-4 text-destructive" />
                )}
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">On-Time Delivery</span>
                  <span className="font-medium">{supplier.on_time_delivery}%</span>
                </div>
                <Progress
                  value={supplier.on_time_delivery}
                  className={cn(
                    "h-1.5",
                    supplier.on_time_delivery >= 95 && "[&>div]:bg-success",
                    supplier.on_time_delivery >= 85 && supplier.on_time_delivery < 95 && "[&>div]:bg-warning",
                    supplier.on_time_delivery < 85 && "[&>div]:bg-destructive"
                  )}
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Quality Score</span>
                  <span className="font-medium">{supplier.quality_score}%</span>
                </div>
                <Progress
                  value={supplier.quality_score}
                  className={cn(
                    "h-1.5",
                    supplier.quality_score >= 95 && "[&>div]:bg-success",
                    supplier.quality_score >= 85 && supplier.quality_score < 95 && "[&>div]:bg-warning",
                    supplier.quality_score < 85 && "[&>div]:bg-destructive"
                  )}
                />
              </div>
            </div>
            
            {index < suppliers.length - 1 && <div className="border-t border-border pt-2" />}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
