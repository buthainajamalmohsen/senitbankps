import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface KPICardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  variant?: "default" | "positive" | "warning" | "danger";
}

const variantStyles = {
  default: "border-border bg-card",
  positive: "border-positive/20 bg-positive/5",
  warning: "border-secondary/30 bg-secondary/5",
  danger: "border-negative/20 bg-negative/5",
};

const iconVariantStyles = {
  default: "bg-primary/10 text-primary",
  positive: "bg-positive/15 text-positive",
  warning: "bg-secondary/20 text-secondary-foreground",
  danger: "bg-negative/15 text-negative",
};

export function KPICard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  variant = "default",
}: KPICardProps) {
  return (
    <div
      className={cn(
        "card-hover hover-lift rounded-lg border p-5 shadow-card animate-slide-up",
        variantStyles[variant]
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 space-y-1">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <div className="flex items-baseline gap-2">
            <p className="text-3xl font-bold tracking-tight gradient-text">{value}</p>
            {trend && (
              <span
                className={cn(
                  "flex items-center text-sm font-medium animate-bounce-soft",
                  trend.isPositive ? "text-positive" : "text-negative"
                )}
              >
                {trend.isPositive ? "↑" : "↓"} {Math.abs(trend.value)}%
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          )}
        </div>
        <div
          className={cn(
            "flex h-12 w-12 items-center justify-center rounded-lg hover-scale transition-all duration-300",
            iconVariantStyles[variant]
          )}
        >
          <Icon className="h-6 w-6" />
        </div>
      </div>
    </div>
  );
}
