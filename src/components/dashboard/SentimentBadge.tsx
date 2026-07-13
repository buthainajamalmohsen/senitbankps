import { cn } from "@/lib/utils";

type SentimentType = "positive" | "neutral" | "negative" | null;

interface SentimentBadgeProps {
  sentiment: SentimentType | string;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
}

const sentimentConfig = {
  positive: {
    label: "Positive",
    className: "bg-positive/12 text-positive border-positive/25",
    dotClassName: "bg-positive",
  },
  neutral: {
    label: "Neutral",
    className: "bg-muted text-muted-foreground border-border",
    dotClassName: "bg-muted-foreground",
  },
  negative: {
    label: "Negative",
    className: "bg-negative/12 text-negative border-negative/25",
    dotClassName: "bg-negative",
  },
  processing: {
    label: "Neutral",
    className: "bg-muted text-muted-foreground border-border animate-pulse",
    dotClassName: "bg-muted-foreground",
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
  const config = sentimentConfig[sentiment as keyof typeof sentimentConfig] || sentimentConfig.processing;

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
