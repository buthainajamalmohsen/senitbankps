import { cn } from "@/lib/utils";

type SentimentType = "positive" | "neutral" | "negative";

interface SentimentBadgeProps {
  sentiment: SentimentType;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
}

const sentimentConfig = {
  positive: {
    label: "إيجابي",
    className: "bg-positive/15 text-positive border-positive/30",
    dotClassName: "bg-positive",
  },
  neutral: {
    label: "محايد",
    className: "bg-secondary/20 text-secondary-foreground border-secondary/30",
    dotClassName: "bg-secondary",
  },
  negative: {
    label: "سلبي",
    className: "bg-negative/15 text-negative border-negative/30",
    dotClassName: "bg-negative",
  },
};

const sizeStyles = {
  sm: "px-2 py-0.5 text-xs",
  md: "px-3 py-1 text-sm",
  lg: "px-4 py-1.5 text-base",
};

export function SentimentBadge({
  sentiment,
  size = "md",
  showLabel = true,
}: SentimentBadgeProps) {
  const config = sentimentConfig[sentiment];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-medium",
        config.className,
        sizeStyles[size]
      )}
    >
      <span
        className={cn(
          "h-2 w-2 rounded-full animate-pulse-subtle",
          config.dotClassName
        )}
      />
      {showLabel && config.label}
    </span>
  );
}
