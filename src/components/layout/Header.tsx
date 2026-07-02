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
import { ar } from "date-fns/locale";

interface HeaderProps {
  title: string;
  subtitle?: string;
  onTabChange?: (tab: string) => void;
}

export function Header({ title, subtitle, onTabChange }: HeaderProps) {
  const navigate = useNavigate();
  const { profile, role } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead, loading } = useNotifications();

  const getRoleLabel = () => {
    switch (role) {
      case "admin": return "مشرف عام";
      case "manager": return "مدير";
      case "employee": return "موظف";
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
    const html = document.documentElement;
    const isArabic = html.lang === 'ar' || html.dir === 'rtl';
    const newLang = isArabic ? 'en' : 'ar';
    const newDir = isArabic ? 'ltr' : 'rtl';

    // Set doc attributes
    html.dir = newDir;
    html.lang = newLang;

    // Set translation cookie to force Google Translate
    document.cookie = `googtrans=/ar/${newLang}; path=/`;
    document.cookie = `googtrans=/ar/${newLang}; path=/; domain=${window.location.hostname}`;

    // Trigger translation through the invisible combo box
    const select = document.querySelector('.goog-te-combo') as HTMLSelectElement;
    if (select) {
      select.value = newLang;
      select.dispatchEvent(new Event('change'));
    } else {
      window.location.reload();
    }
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
            aria-label="بحث في المحادثات"
            placeholder="بحث في المحادثات..."
            className="w-[240px] pr-9 text-sm"
          />
        </div>

        {/* Translation Icon */}
        <Button
          variant="ghost"
          size="icon"
          className="group/lang relative"
          onClick={toggleLanguage}
          title="تبديل اللغة English / عربي"
          aria-label="تبديل اللغة بين الإنجليزية والعربية"
        >
          <Languages className="h-5 w-5 text-muted-foreground group-hover/lang:text-primary transition-colors" />
        </Button>

        {/* Notifications */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              aria-label={unreadCount > 0 ? `الإشعارات، ${unreadCount} غير مقروءة` : "الإشعارات"}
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
                <h3 className="font-bold">الإشعارات</h3>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs text-muted-foreground"
                  onClick={markAllAsRead}
                  disabled={unreadCount === 0}
                >
                  تحديد الكل كمقروء
                </Button>
              </div>
            </div>
            <ScrollArea className="h-[300px]">
              <div className="divide-y divide-border">
                {loading ? (
                  <div className="flex items-center justify-center p-8">
                    <span className="text-sm text-muted-foreground">جاري التحميل...</span>
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="flex items-center justify-center p-8">
                    <span className="text-sm text-muted-foreground">لا توجد إشعارات</span>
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
                            locale: ar,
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
                عرض جميع الإشعارات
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
              <AvatarImage src={profile.avatar_url} alt={profile?.full_name || "صورة المستخدم"} />
            ) : null}
            <AvatarFallback className="bg-gradient-to-br from-primary to-primary/70 text-primary-foreground text-sm font-bold">
              {profile?.full_name ? profile.full_name.charAt(0).toUpperCase() : <User className="h-4 w-4" />}
            </AvatarFallback>
          </Avatar>
          <div className="hidden text-right md:block">
            <p className="text-sm font-semibold leading-tight">{profile?.full_name || "مستخدم"}</p>
            <p className="text-[10px] text-muted-foreground">{getRoleLabel()}</p>
          </div>
        </button>
      </div>
    </header>
  );
}
