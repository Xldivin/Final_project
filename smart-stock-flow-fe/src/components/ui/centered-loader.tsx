import { cn } from "@/lib/utils";

export function CenteredLoader({ label = "Loading data...", className }: { label?: string; className?: string }) {
  return (
    <div className={cn("flex min-h-[320px] flex-col items-center justify-center gap-3 text-muted-foreground", className)}>
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary/25 border-t-primary" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}
