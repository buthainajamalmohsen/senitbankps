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
    accent:   "bg-primary",
    chip:     "bg-primary/10 text-primary",
    hoverBorder: "hover:border-primary/40",
  },
  positive: {
    accent:   "bg-positive",
    chip:     "bg-positive/10 text-positive",
    hoverBorder: "hover:border-positive/40",
  },
  warning: {
    accent:   "bg-secondary",
    chip:     "bg-secondary/10 text-secondary",
    hoverBorder: "hover:border-secondary/40",
  },
  danger: {
    accent:   "bg-negative",
    chip:     "bg-negative/10 text-negative",
    hoverBorder: "hover:border-negative/40",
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

  return <>{displayed.toLocaleString('en-US')}</>;
}

export function KPICard({ title, value, subtitle, icon: Icon, trend, variant = "default" }: KPICardProps) {
  const cfg = variantConfig[variant];
  const isNumeric = typeof value === 'number';

  return (
    <div className={cn(
      "group relative overflow-hidden rounded-2xl border border-border bg-card shadow-card",
      "transition-all duration-300 ease-out cursor-default hover:-translate-y-0.5 hover:shadow-card-hover",
      cfg.hoverBorder,
    )}>
      {/* ── Thin color accent — the only splash of color ── */}
      <span className={cn("absolute inset-x-0 top-0 h-1", cfg.accent)} aria-hidden="true" />

      <div className="px-5 pt-5 pb-4">
        {/* ── Title + tinted icon chip ── */}
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-muted-foreground leading-tight flex-1 text-right">
            {title}
          </p>
          <div className={cn(
            "flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl",
            "transition-transform duration-300 group-hover:scale-105",
            cfg.chip,
          )}>
            <Icon className="h-4 w-4" aria-hidden="true" />
          </div>
        </div>

        {/* ── Value ── */}
        <div className="mt-3 flex items-end justify-between gap-3">
          <div className="flex items-baseline gap-2 flex-wrap">
            <p className="text-3xl font-black text-foreground leading-none tabular-nums">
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
        </div>
        {subtitle && (
          <p className="text-xs text-muted-foreground/70 mt-1.5">{subtitle}</p>
        )}
      </div>
    </div>
  );
}
