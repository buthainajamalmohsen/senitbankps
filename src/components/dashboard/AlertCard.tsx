import { AlertTriangle, Clock, User } from "lucide-react";
import { SentimentBadge } from "./SentimentBadge";
import { ChannelIcon } from "./ChannelIcon";
import { cn } from "@/lib/utils";

interface AlertCardProps {
  customerName: string;
  message: string;
  time: string;
  channel: "whatsapp" | "facebook" | "livechat";
  sentiment: "positive" | "neutral" | "negative";
  isUrgent?: boolean;
  onClick?: () => void;
}

export function AlertCard({
  customerName,
  message,
  time,
  channel,
  sentiment,
  isUrgent = false,
  onClick,
}: AlertCardProps) {
  return (
    <div
      onClick={onClick}
      className={cn(
        "card-hover rounded-lg border p-4 shadow-card transition-all",
        onClick && "cursor-pointer",
        isUrgent
          ? "border-negative/30 bg-negative/5"
          : "border-border bg-card"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <ChannelIcon channel={channel} size="sm" />
          <div className="flex items-center gap-2 text-sm font-medium">
            <User className="h-4 w-4 text-muted-foreground" />
            {customerName}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isUrgent && (
            <AlertTriangle className="h-4 w-4 text-negative animate-pulse-subtle" />
          )}
          <SentimentBadge sentiment={sentiment} size="sm" />
        </div>
      </div>
      
      <p className="mt-3 text-sm leading-relaxed text-foreground line-clamp-2">
        {message}
      </p>
      
      <div className="mt-3 flex items-center gap-1 text-xs text-muted-foreground">
        <Clock className="h-3 w-3" />
        {time}
      </div>
    </div>
  );
}
