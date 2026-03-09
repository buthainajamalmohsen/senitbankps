import { useState } from "react";
import {
  LayoutDashboard,
  MessageSquare,
  BarChart3,
  Users,
  Settings,
  Brain,
  TrendingUp,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Shield,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { RoleGate } from "@/components/RoleGate";
import pibLogo from "@/assets/pib-logo.jpg";

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const menuItems = [
  { id: "dashboard", label: "لوحة المعلومات", icon: LayoutDashboard, roles: ["admin", "manager", "employee"] },
  { id: "conversations", label: "المحادثات", icon: MessageSquare, roles: ["admin", "manager", "employee"] },
  { id: "settings", label: "الإعدادات", icon: Settings, roles: ["admin", "manager", "employee"] },
  { id: "analytics", label: "التحليلات", icon: BarChart3, roles: ["admin", "manager"] },
  { id: "evaluation", label: "تقييم المحادثات", icon: Brain, roles: ["admin", "manager"] },
  { id: "performance", label: "أداء الموظفين", icon: TrendingUp, roles: ["admin", "manager"] },
  { id: "alerts", label: "التنبيهات", icon: AlertTriangle, roles: ["admin", "manager"] },
  { id: "team", label: "فريق العمل", icon: Users, roles: ["admin"] },
] as const;

type AppRole = "admin" | "manager" | "employee";

export function Sidebar({ activeTab, onTabChange }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const { role, signOut, profile } = useAuth();

  const getRoleBadge = () => {
    switch (role) {
      case "admin":
        return { label: "مشرف عام", color: "bg-destructive text-destructive-foreground" };
      case "manager":
        return { label: "مشرف فريق", color: "bg-secondary text-secondary-foreground" };
      case "employee":
        return { label: "موظف خدمة عملاء", color: "bg-muted text-muted-foreground" };
      default:
        return null;
    }
  };

  const roleBadge = getRoleBadge();

  return (
    <aside
      className={cn(
        "flex h-screen flex-col border-l border-border bg-sidebar transition-all duration-500 ease-out",
        collapsed ? "w-[72px]" : "w-[260px]"
      )}
    >
      {/* Logo & Brand */}
      <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-4">
        {!collapsed && (
          <div className="flex items-center gap-3 animate-fade-in">
            <img src={pibLogo} alt="PIB Logo" className="h-10 w-10 object-contain hover-scale" />
            <div>
              <h1 className="text-base font-bold text-sidebar-foreground gradient-text">SentiBank</h1>
              <p className="text-xs text-muted-foreground">البنك الإسلامي الفلسطيني</p>
            </div>
          </div>
        )}
        {collapsed && (
          <img src={pibLogo} alt="PIB Logo" className="mx-auto h-10 w-10 object-contain hover-scale animate-scale-up" />
        )}
      </div>

      {/* User Role Badge */}
      {!collapsed && roleBadge && (
        <div className="border-b border-sidebar-border p-3">
          <div className="flex items-center gap-2 rounded-lg bg-sidebar-accent p-2">
            <Shield className="h-4 w-4 text-sidebar-foreground" />
            <div className="flex-1">
              <p className="text-xs font-medium text-sidebar-foreground truncate">
                {profile?.full_name || "مستخدم"}
              </p>
              <span className={cn("inline-block mt-1 rounded-full px-2 py-0.5 text-[10px] font-bold", roleBadge.color)}>
                {roleBadge.label}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <RoleGate key={item.id} allowedRoles={item.roles as unknown as AppRole[]}>
              <Button
                variant="ghost"
                onClick={() => onTabChange(item.id)}
                className={cn(
                  "w-full justify-start gap-3 px-3 py-2.5 font-medium transition-all duration-300 ripple",
                  collapsed && "justify-center px-2",
                  isActive
                    ? "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90 hover-glow"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:translate-x-1"
                )}
              >
                <Icon className={cn("h-5 w-5 shrink-0 transition-transform duration-300", isActive && "text-current animate-bounce-soft")} />
                {!collapsed && <span className="transition-all duration-300">{item.label}</span>}
              </Button>
            </RoleGate>
          );
        })}
      </nav>

      {/* Logout & Collapse */}
      <div className="border-t border-sidebar-border p-3 space-y-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={signOut}
          className={cn(
            "w-full gap-2 text-destructive hover:bg-destructive/10 hover:text-destructive",
            collapsed ? "justify-center" : "justify-start"
          )}
        >
          <LogOut className="h-4 w-4" />
          {!collapsed && <span>تسجيل الخروج</span>}
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => setCollapsed(!collapsed)}
          className="w-full justify-center text-muted-foreground hover:text-foreground transition-all duration-300 hover:bg-sidebar-accent"
        >
          {collapsed ? <ChevronLeft className="h-4 w-4 transition-transform duration-300 hover:scale-125" /> : <ChevronRight className="h-4 w-4 transition-transform duration-300 hover:scale-125" />}
        </Button>
      </div>
    </aside>
  );
}
