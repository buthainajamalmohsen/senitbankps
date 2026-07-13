import { Bell, Search, User, MessageSquare, AlertTriangle, CheckCircle, Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useNotifications } from "@/hooks/useNotifications";
import { formatDistanceToNow } from "date-fns";
import { ar, enUS } from "date-fns/locale";
import { useTranslation } from "react-i18next";

interface HeaderProps {
  title: string;
  subtitle?: string;
  onTabChange?: (tab: string) => void;
}

export function Header({ title, subtitle, onTabChange }: HeaderProps) {
  const navigate = useNavigate();
  const { profile, role } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead, loading } = useNotifications();
  const { t, i18n } = useTranslation();
  const dateLocale = i18n.language === "en" ? enUS : ar;

  const getRoleLabel = () => {
    switch (role) {
      case "admin": return t("roles.admin");
      case "manager": return t("roles.manager");
      case "employee": return t("roles.employee");
      default: return "";
    }
  };

  const getNotificationIcon = (type: "urgent" | "message" | "success") => {
    switch (type) {
      case "urgent":
        return <AlertTriangle className="h-4 w-4 text-destructive" />;
      case "success":
        return <CheckCircle className="h-4 w-4 text-primary" />;
      default:
        return <MessageSquare className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const toggleLanguage = () => {
    i18n.changeLanguage(i18n.language === "ar" ? "en" : "ar");
  };

  return (
    <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-border px-6 backdrop-blur-xl"
      style={{ background: "hsl(var(--background) / 0.85)" }}
    >
      <div className="flex items-center gap-3">
        {/* Animated accent line */}
        <div className="h-8 w-0.5 rounded-full bg-gradient-to-b from-primary via-primary/60 to-transparent hidden sm:block" />
        <div>
          <h1 className="text-lg font-black gradient-text leading-tight">{title}</h1>
          {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
        </div>
      </div>

      <div className="flex items-center gap-4">
        {/* Search */}
        <div className="relative hidden md:block">
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label={t("header.searchAria")}
            placeholder={t("header.searchPlaceholder")}
            className="w-[240px] pr-9 ps-9 text-sm"
          />
        </div>

        {/* Language switcher */}
        <Button
          variant="ghost"
          size="sm"
          className="group/lang relative gap-1.5 px-2.5"
          onClick={toggleLanguage}
          title={t("language.toggle")}
          aria-label={t("language.toggle")}
        >
          <Languages className="h-5 w-5 text-muted-foreground group-hover/lang:text-primary transition-colors" />
          <span className="text-xs font-bold text-muted-foreground group-hover/lang:text-primary transition-colors">
            {i18n.language === "ar" ? "EN" : "ع"}
          </span>
        </Button>

        {/* Notifications */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-destructive opacity-75" />
                  <span className="relative flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground">
                    {unreadCount}
                  </span>
                </span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 p-0">
            <div className="border-b border-border p-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold">Notifications</h3>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs text-muted-foreground"
                  onClick={markAllAsRead}
                  disabled={unreadCount === 0}
                >
                  Mark all as read
                </Button>
              </div>
            </div>
            <ScrollArea className="h-[300px]">
              <div className="divide-y divide-border">
                {loading ? (
                  <div className="flex items-center justify-center p-8">
                    <span className="text-sm text-muted-foreground">Loading...</span>
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="flex items-center justify-center p-8">
                    <span className="text-sm text-muted-foreground">No notifications</span>
                  </div>
                ) : (
                  notifications.map((notification) => (
                    <div
                      key={notification.id}
                      className={`flex cursor-pointer gap-3 p-4 transition-colors hover:bg-muted/50 ${!notification.is_read ? "bg-muted/30" : ""
                        }`}
                      onClick={() => {
                        markAsRead(notification.id);

                        // Extract Conversation ID if present in the title [CID:xxxx]
                        const cidMatch = notification.title.match(/\[CID:(.*?)\]/);
                        const conversationId = cidMatch ? cidMatch[1] : null;

                        if (conversationId && onTabChange) {
                          onTabChange('conversations');
                          // We can dispatch a custom event to tell ConversationsPage to open this ID
                          setTimeout(() => {
                            window.dispatchEvent(new CustomEvent('open-conversation', { detail: { id: conversationId } }));
                          }, 100);
                        } else if (onTabChange) {
                          onTabChange('conversations');
                        }
                      }}
                    >
                      <div className="mt-1">{getNotificationIcon(notification.type)}</div>
                      <div className="flex-1 space-y-1">
                        <p className={`text-sm ${!notification.is_read ? "font-bold" : "font-medium"}`}>
                          {notification.title}
                        </p>
                        <p className="text-xs text-muted-foreground">{notification.message}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(notification.created_at), {
                            addSuffix: true,
                            locale: dateLocale,
                          })}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>
            <div className="border-t border-border p-2">
              <Button variant="ghost" className="w-full text-sm">
                View all notifications
              </Button>
            </div>
          </PopoverContent>
        </Popover>

        {/* Theme Toggle */}
        <ThemeToggle />

        {/* User Profile */}
        <button
          onClick={() => navigate("/profile")}
          className="flex items-center gap-2.5 rounded-xl border border-border bg-card/60 px-3 py-2 transition-all duration-200 hover:bg-accent hover:border-primary/30 hover:shadow-[0_0_12px_hsl(var(--primary)/0.1)] group"
        >
          <Avatar className="h-8 w-8 ring-2 ring-primary/20 group-hover:ring-primary/40 transition-all duration-200">
            {profile?.avatar_url ? (
              <AvatarImage src={profile.avatar_url} alt={profile?.full_name || "User picture"} />
            ) : null}
            <AvatarFallback className="bg-gradient-to-br from-primary to-primary/70 text-primary-foreground text-sm font-bold">
              {profile?.full_name ? profile.full_name.charAt(0).toUpperCase() : <User className="h-4 w-4" />}
            </AvatarFallback>
          </Avatar>
          <div className="hidden text-right md:block">
            <p className="text-sm font-semibold leading-tight">{profile?.full_name || "User"}</p>
            <p className="text-[10px] text-muted-foreground">{getRoleLabel()}</p>
          </div>
        </button>
      </div>
    </header>
  );
}
