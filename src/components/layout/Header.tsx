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

type NotificationType = "urgent" | "message" | "success";

interface Notification {
  id: number;
  type: NotificationType;
  title: string;
  message: string;
  time: string;
}

// إشعارات المشرف العام (Admin)
const adminNotifications: Notification[] = [
  {
    id: 1,
    type: "urgent",
    title: "تنبيه أمني",
    message: "محاولة دخول مشبوهة تم رصدها على النظام",
    time: "منذ 2 دقيقة",
  },
  {
    id: 2,
    type: "message",
    title: "طلب ترقية",
    message: "طلب ترقية موظف أحمد حسن إلى مدير ينتظر الموافقة",
    time: "منذ 10 دقائق",
  },
  {
    id: 3,
    type: "urgent",
    title: "تقرير الأداء الشهري",
    message: "انخفاض في أداء قسم خدمة العملاء بنسبة 15%",
    time: "منذ 30 دقيقة",
  },
  {
    id: 4,
    type: "success",
    title: "نسخة احتياطية",
    message: "تم إنشاء نسخة احتياطية للنظام بنجاح",
    time: "منذ ساعة",
  },
  {
    id: 5,
    type: "message",
    title: "موظف جديد",
    message: "تم تسجيل موظف جديد: سارة محمود - بانتظار التفعيل",
    time: "منذ ساعتين",
  },
];

// إشعارات المدير (Manager)
const managerNotifications: Notification[] = [
  {
    id: 1,
    type: "urgent",
    title: "حالة حرجة",
    message: "عميل VIP ينتظر الرد منذ 20 دقيقة",
    time: "منذ 2 دقيقة",
  },
  {
    id: 2,
    type: "message",
    title: "طلب مساعدة",
    message: "الموظف سارة تطلب مساعدة في محادثة معقدة",
    time: "منذ 5 دقائق",
  },
  {
    id: 3,
    type: "urgent",
    title: "تقييم سلبي",
    message: "محادثة تحتاج مراجعة عاجلة - تقييم 1/5",
    time: "منذ 15 دقيقة",
  },
  {
    id: 4,
    type: "success",
    title: "إنجاز الفريق",
    message: "الفريق حقق هدف الاستجابة لهذا الأسبوع",
    time: "منذ 30 دقيقة",
  },
  {
    id: 5,
    type: "message",
    title: "تقرير يومي",
    message: "تقرير أداء الفريق اليومي جاهز للمراجعة",
    time: "منذ ساعة",
  },
];

// إشعارات الموظف (Employee)
const employeeNotifications: Notification[] = [
  {
    id: 1,
    type: "message",
    title: "رسالة جديدة",
    message: "محمد أحمد أرسل استفساراً عن القروض",
    time: "منذ 2 دقيقة",
  },
  {
    id: 2,
    type: "urgent",
    title: "عميل ينتظر",
    message: "العميل فاطمة علي ينتظر ردك منذ 10 دقائق",
    time: "منذ 5 دقائق",
  },
  {
    id: 3,
    type: "success",
    title: "تقييم إيجابي",
    message: "حصلت على تقييم 5/5 من العميل أحمد",
    time: "منذ 15 دقيقة",
  },
  {
    id: 4,
    type: "message",
    title: "تذكير",
    message: "لديك 3 محادثات مفتوحة تحتاج متابعة",
    time: "منذ 30 دقيقة",
  },
];

const getNotificationsByRole = (role: string | null): Notification[] => {
  switch (role) {
    case "admin":
      return adminNotifications;
    case "manager":
      return managerNotifications;
    case "employee":
    default:
      return employeeNotifications;
  }
};

export function Header({ title, subtitle }: HeaderProps) {
  const navigate = useNavigate();
  const { profile, role } = useAuth();
  
  const notifications = getNotificationsByRole(role);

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
