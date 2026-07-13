import { MessageCircle, Send, MessagesSquare, Instagram } from "lucide-react";
import { cn } from "@/lib/utils";

export type ChannelType = "whatsapp" | "facebook" | "instagram" | "livechat";

interface ChannelIconProps {
  channel: ChannelType;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
}

const channelConfig: Record<ChannelType, { label: string; icon: typeof MessageCircle; className: string }> = {
  whatsapp: {
    label: "WhatsApp",
    icon: MessageCircle,
    className: "bg-[hsl(145,70%,45%)]/15 text-[hsl(145,70%,40%)]",
  },
  facebook: {
    label: "Messenger",
    icon: Send,
    className: "bg-[hsl(280,80%,55%)]/15 text-[hsl(280,80%,50%)]",
  },
  instagram: {
    label: "Instagram",
    icon: Instagram,
    className: "bg-[hsl(330,80%,55%)]/15 text-[hsl(330,80%,50%)]",
  },
  livechat: {
    label: "Live conversation",
    icon: MessagesSquare,
    className: "bg-primary/15 text-primary",
  },
};

const sizeStyles = {
  sm: { wrapper: "h-6 w-6", icon: "h-3 w-3" },
  md: { wrapper: "h-8 w-8", icon: "h-4 w-4" },
  lg: { wrapper: "h-10 w-10", icon: "h-5 w-5" },
};

export function ChannelIcon({
  channel,
  size = "md",
  showLabel = false,
}: ChannelIconProps) {
  const config = channelConfig[channel];
  const Icon = config.icon;

  return (
    <div className="inline-flex items-center gap-2">
      <div
        className={cn(
          "flex items-center justify-center rounded-lg",
          config.className,
          sizeStyles[size].wrapper
        )}
      >
        <Icon className={sizeStyles[size].icon} />
      </div>
      {showLabel && (
        <span className="text-sm font-medium text-foreground">
          {config.label}
        </span>
      )}
    </div>
  );
}
