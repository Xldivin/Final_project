import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface StatsCardProps {
  title: string;
  value: string;
  change?: string;
  changeType?: "positive" | "negative" | "neutral";
  icon: LucideIcon;
  gradient?: boolean;
  className?: string;
}

export function StatsCard({
  title,
  value,
  change,
  changeType = "neutral",
  icon: Icon,
  gradient = false,
  className,
}: StatsCardProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border border-border p-6 transition-all duration-300 hover:shadow-lg",
        gradient ? "gradient-primary text-primary-foreground" : "bg-card",
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <p className={cn("text-sm font-medium", gradient ? "text-primary-foreground/80" : "text-muted-foreground")}>
            {title}
          </p>
          <p className={cn("text-3xl font-bold tracking-tight animate-number", gradient && "text-primary-foreground")}>
            {value}
          </p>
          {change && (
            <div className="flex items-center gap-1">
              <span
                className={cn(
                  "text-xs font-medium",
                  changeType === "positive" && (gradient ? "text-primary-foreground" : "text-success"),
                  changeType === "negative" && (gradient ? "text-primary-foreground" : "text-destructive"),
                  changeType === "neutral" && (gradient ? "text-primary-foreground/80" : "text-muted-foreground")
                )}
              >
                {change}
              </span>
              <span className={cn("text-xs", gradient ? "text-primary-foreground/60" : "text-muted-foreground")}>
                vs last month
              </span>
            </div>
          )}
        </div>
        <div
          className={cn(
            "flex h-12 w-12 items-center justify-center rounded-xl",
            gradient ? "bg-primary-foreground/20" : "bg-primary/10"
          )}
        >
          <Icon className={cn("h-6 w-6", gradient ? "text-primary-foreground" : "text-primary")} />
        </div>
      </div>

      {/* Decorative element */}
      {gradient && (
        <div className="absolute -bottom-4 -right-4 h-24 w-24 rounded-full bg-primary-foreground/10 blur-2xl" />
      )}
    </div>
  );
}
