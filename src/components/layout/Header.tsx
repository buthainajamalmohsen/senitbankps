import { Bell, Search, User, MessageSquare, AlertTriangle, CheckCircle, Shield } from "lucide-react";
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

interface HeaderProps {
  title: string;
  subtitle?: string;
}

const notifications = [
  {
    id: 1,
    type: "urgent" as const,
    title: "تنبيه عاجل",
    message: "عميل غاضب ينتظر الرد منذ 15 دقيقة",
    time: "منذ 2 دقيقة",
  },
  {
    id: 2,
    type: "message" as const,
    title: "رسالة جديدة",
    message: "محمد أحمد أرسل استفساراً عن القروض",
    time: "منذ 5 دقائق",
  },
  {
    id: 3,
    type: "success" as const,
    title: "تم الحل",
    message: "تم حل مشكلة العميل فاطمة علي بنجاح",
    time: "منذ 10 دقائق",
  },
  {
    id: 4,
    type: "urgent" as const,
    title: "تقييم سلبي",
    message: "محادثة جديدة تحتاج مراجعة - تقييم 2/5",
    time: "منذ 15 دقيقة",
  },
  {
    id: 5,
    type: "message" as const,
    title: "طلب مساعدة",
    message: "موظف سارة تطلب مساعدة في محادثة",
    time: "منذ 20 دقيقة",
  },
];

export function Header({ title, subtitle }: HeaderProps) {
  const navigate = useNavigate();
  const { profile, role } = useAuth();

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

  return (
    <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-border bg-background/95 px-6 backdrop-blur">
      <div>
        <h1 className="text-xl font-bold">{title}</h1>
        {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-4">
        {/* Search */}
        <div className="relative hidden md:block">
          <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="بحث في المحادثات..."
            className="w-[240px] pr-9 text-sm"
          />
        </div>

        {/* Notifications */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="h-5 w-5" />
              {notifications.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-destructive opacity-75" />
                  <span className="relative flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground">
                    {notifications.length}
                  </span>
                </span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 p-0">
            <div className="border-b border-border p-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold">الإشعارات</h3>
                <Button variant="ghost" size="sm" className="text-xs text-muted-foreground">
                  تحديد الكل كمقروء
                </Button>
              </div>
            </div>
            <ScrollArea className="h-[300px]">
              <div className="divide-y divide-border">
                {notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className="flex cursor-pointer gap-3 p-4 transition-colors hover:bg-muted/50"
                  >
                    <div className="mt-1">{getNotificationIcon(notification.type)}</div>
                    <div className="flex-1 space-y-1">
                      <p className="text-sm font-medium">{notification.title}</p>
                      <p className="text-xs text-muted-foreground">{notification.message}</p>
                      <p className="text-xs text-muted-foreground">{notification.time}</p>
                    </div>
                  </div>
                ))}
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
          className="flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2 transition-colors hover:bg-accent"
        >
          <Avatar className="h-9 w-9">
            {profile?.avatar_url ? (
              <AvatarImage src={profile.avatar_url} alt={profile?.full_name || "صورة المستخدم"} />
            ) : null}
            <AvatarFallback className="bg-primary text-primary-foreground">
              {profile?.full_name ? profile.full_name.charAt(0).toUpperCase() : <User className="h-5 w-5" />}
            </AvatarFallback>
          </Avatar>
          <div className="hidden text-right md:block">
            <p className="text-sm font-medium">{profile?.full_name || "مستخدم"}</p>
            <p className="text-xs text-muted-foreground">{getRoleLabel()}</p>
          </div>
        </button>
      </div>
    </header>
  );
}
