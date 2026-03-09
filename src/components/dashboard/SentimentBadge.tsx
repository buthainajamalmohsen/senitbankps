import { cn } from "@/lib/utils";

type SentimentType = "positive" | "neutral" | "negative" | null;

interface SentimentBadgeProps {
  sentiment: SentimentType | string;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
}

const sentimentConfig = {
  positive: {
    label: "إيجابي",
    className: "bg-green-100 text-green-700 border-green-200",
    dotClassName: "bg-green-500",
  },
  neutral: {
    label: "محايد",
    className: "bg-blue-100 text-blue-700 border-blue-200",
    dotClassName: "bg-blue-500",
  },
  negative: {
    label: "سلبي",
    className: "bg-red-100 text-red-700 border-red-200",
    dotClassName: "bg-red-500",
  },
  processing: {
    label: "محايد",
    className: "bg-blue-100 text-blue-700 border-blue-200 animate-pulse",
    dotClassName: "bg-blue-500",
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
