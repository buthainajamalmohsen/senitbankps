import { useEffect, useRef, useState } from "react";
import { LucideIcon, TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface KPICardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: { value: number; isPositive: boolean };
  variant?: "default" | "positive" | "warning" | "danger";
}

const variantConfig = {
  default: {
    headerBg: "bg-[hsl(148,100%,16%)]",
    darkHeader: "dark:bg-primary/18 dark:border-b dark:border-primary/15",
    border: "border-primary/25 dark:border-primary/15",
    iconWrap: "bg-white/20 dark:bg-primary/20",
    iconColor: "text-white dark:text-primary",
    glow: "hover:shadow-[0_16px_40px_hsl(148,80%,12%,0.28)] dark:hover:shadow-[0_12px_40px_hsl(var(--primary)/0.28)]",
  },
  positive: {
    headerBg: "bg-[hsl(142,60%,32%)]",
    darkHeader: "dark:bg-positive/18 dark:border-b dark:border-positive/15",
    border: "border-positive/25 dark:border-positive/15",
    iconWrap: "bg-white/20 dark:bg-positive/20",
    iconColor: "text-white dark:text-positive",
    glow: "hover:shadow-[0_16px_40px_hsl(142,65%,18%,0.28)] dark:hover:shadow-[0_12px_40px_hsl(var(--positive)/0.28)]",
  },
  warning: {
    headerBg: "bg-[hsl(38,68%,40%)]",
    darkHeader: "dark:bg-secondary/18 dark:border-b dark:border-secondary/15",
    border: "border-secondary/30 dark:border-secondary/20",
    iconWrap: "bg-white/20 dark:bg-secondary/20",
    iconColor: "text-white dark:text-secondary",
    glow: "hover:shadow-[0_16px_40px_hsl(38,70%,22%,0.30)] dark:hover:shadow-[0_12px_40px_hsl(var(--secondary)/0.30)]",
  },
  danger: {
    headerBg: "bg-[hsl(0,72%,48%)]",
    darkHeader: "dark:bg-negative/18 dark:border-b dark:border-negative/15",
    border: "border-negative/25 dark:border-negative/15",
    iconWrap: "bg-white/20 dark:bg-negative/20",
    iconColor: "text-white dark:text-negative",
    glow: "hover:shadow-[0_16px_40px_hsl(0,70%,28%,0.28)] dark:hover:shadow-[0_12px_40px_hsl(var(--negative)/0.28)]",
  },
};

function AnimatedNumber({ value }: { value: number }) {
  const [displayed, setDisplayed] = useState(0);
  const frameRef = useRef<number | null>(null);
  const startRef = useRef<number | null>(null);
  const duration = 900;

  useEffect(() => {
    if (frameRef.current) cancelAnimationFrame(frameRef.current);
    startRef.current = null;
    const from = displayed;

    const step = (ts: number) => {
      if (!startRef.current) startRef.current = ts;
      const progress = Math.min((ts - startRef.current) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 4);
      setDisplayed(Math.round(from + (value - from) * eased));
      if (progress < 1) frameRef.current = requestAnimationFrame(step);
    };

    frameRef.current = requestAnimationFrame(step);
    return () => { if (frameRef.current) cancelAnimationFrame(frameRef.current); };
  }, [value]);

  return <>{displayed.toLocaleString('ar-EG')}</>;
}

export function KPICard({ title, value, subtitle, icon: Icon, trend, variant = "default" }: KPICardProps) {
  const cfg = variantConfig[variant];
  const isNumeric = typeof value === 'number';

  return (
    <div className={cn(
      "group relative overflow-hidden rounded-2xl border shadow-card",
      "transition-all duration-300 ease-out cursor-default hover:-translate-y-0.5",
      cfg.border,
      cfg.glow,
    )}>
      {/* ── Colored header — solid in light mode, subtle in dark ── */}
      <div className={cn(
        "relative flex items-center justify-between gap-3 px-5 py-3.5",
        cfg.headerBg,
        cfg.darkHeader,
      )}>
        <p className="text-sm font-bold text-white/90 dark:text-foreground/75 leading-tight flex-1 text-right">
          {title}
        </p>
        <div className={cn(
          "flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl",
          "transition-transform duration-300 group-hover:scale-105",
          cfg.iconWrap,
        )}>
          <Icon className={cn("h-4 w-4", cfg.iconColor)} aria-hidden="true" />
        </div>
      </div>

      {/* ── Value body ── */}
      <div className="bg-card px-5 py-4 flex items-end justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2 flex-wrap">
            <p className="text-3xl font-black gradient-text leading-none tabular-nums">
              {isNumeric ? <AnimatedNumber value={value as number} /> : value}
            </p>
            {trend && (
              <span className={cn(
                "flex items-center gap-0.5 text-sm font-semibold px-1.5 py-0.5 rounded-full",
                trend.isPositive
                  ? "text-positive bg-positive/12"
                  : "text-negative bg-negative/12"
              )}>
                {trend.isPositive
                  ? <TrendingUp className="h-3 w-3" />
                  : <TrendingDown className="h-3 w-3" />}
                {Math.abs(trend.value)}%
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-xs text-muted-foreground/70 mt-1">{subtitle}</p>
          )}
        </div>
      </div>
    </div>
  );
}
