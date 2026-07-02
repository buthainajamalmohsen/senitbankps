import { useState } from "react";
import {
  LayoutDashboard,
  MessageSquare,
  BarChart3,
  Users,
  Settings,
  Brain,
  BookOpen,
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
  { id: "dashboard",     label: "لوحة المعلومات",    icon: LayoutDashboard, roles: ["admin", "manager", "employee"] },
  { id: "conversations", label: "المحادثات",           icon: MessageSquare,   roles: ["admin", "manager", "employee"] },
  { id: "settings",      label: "الإعدادات",           icon: Settings,        roles: ["admin", "manager", "employee"] },
  { id: "analytics",     label: "التحليلات",           icon: BarChart3,       roles: ["admin", "manager"] },
  { id: "evaluation",    label: "تقييم المحادثات",    icon: Brain,           roles: ["admin", "manager"] },
  { id: "knowledge",     label: "قاعدة المعرفة",       icon: BookOpen,        roles: ["admin", "manager"] },
  { id: "performance",   label: "أداء الموظفين",      icon: TrendingUp,      roles: ["admin", "manager"] },
  { id: "alerts",        label: "التنبيهات",           icon: AlertTriangle,   roles: ["admin", "manager"] },
  { id: "team",          label: "فريق العمل",          icon: Users,           roles: ["admin"] },
] as const;

type AppRole = "admin" | "manager" | "employee";

const roleMeta: Record<string, { label: string; color: string; dot: string }> = {
  admin:    { label: "مشرف عام",           color: "bg-red-500/20 text-red-300 border-red-500/30",       dot: "bg-red-400" },
  manager:  { label: "مشرف فريق",          color: "bg-amber-500/20 text-amber-300 border-amber-500/30", dot: "bg-amber-400" },
  employee: { label: "موظف خدمة عملاء",   color: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30", dot: "bg-emerald-400" },
};

export function Sidebar({ activeTab, onTabChange }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const { role, signOut, profile } = useAuth();

  const rm = role ? roleMeta[role] : null;

  return (
    <aside
      className={cn(
        "sidebar-gradient relative flex h-screen flex-col transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
        "border-l border-[hsl(148_35%_11%)]",
        collapsed ? "w-[72px]" : "w-[260px]"
      )}
    >
      {/* Decorative ambient glow */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute -top-20 -right-20 h-64 w-64 rounded-full opacity-20"
          style={{ background: "radial-gradient(circle, hsl(148,80%,30%) 0%, transparent 70%)" }}
        />
        <div
          className="absolute -bottom-16 -left-16 h-48 w-48 rounded-full opacity-15"
          style={{ background: "radial-gradient(circle, hsl(38,70%,45%) 0%, transparent 70%)" }}
        />
      </div>

      {/* Logo & Brand */}
      <div className={cn(
        "relative flex h-16 items-center border-b border-[hsl(148_35%_11%)]",
        collapsed ? "justify-center px-2" : "justify-between px-4"
      )}>
        {!collapsed ? (
          <div className="flex items-center gap-3 animate-fade-in">
            <div className="relative flex-shrink-0">
              <img
                src={pibLogo}
                alt="PIB Logo"
                className="h-10 w-10 rounded-lg object-contain ring-1 ring-white/10 hover-scale"
              />
              <span className="absolute -bottom-0.5 -left-0.5 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-sidebar-background animate-pulse-subtle" />
            </div>
            <div>
              <h1 className="text-base font-bold text-white tracking-wide">
                Senti<span className="text-amber-400">Bank</span>
              </h1>
              <p className="text-[10px] text-sidebar-foreground/50 leading-none mt-0.5">البنك الإسلامي الفلسطيني</p>
            </div>
          </div>
        ) : (
          <div className="relative mx-auto">
            <img
              src={pibLogo}
              alt="PIB"
              className="h-10 w-10 rounded-lg object-contain ring-1 ring-white/10 hover-scale animate-scale-up"
            />
            <span className="absolute -bottom-0.5 -left-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-sidebar-background animate-pulse-subtle" />
          </div>
        )}
      </div>

      {/* User Card */}
      {!collapsed && rm && (
        <div className="relative border-b border-[hsl(148_35%_11%)] px-3 py-3 animate-fade-in">
          <div className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2.5 ring-1 ring-white/8 backdrop-blur-sm">
            <div className="relative flex-shrink-0">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-emerald-600 to-emerald-800 text-white font-bold text-sm ring-2 ring-white/10">
                {profile?.full_name ? profile.full_name.charAt(0) : <Shield className="h-4 w-4" />}
              </div>
              <span className={cn("absolute -bottom-0.5 -left-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-sidebar-background", rm.dot)} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white leading-tight">
                {profile?.full_name || "مستخدم"}
              </p>
              <span className={cn(
                "mt-1 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium",
                rm.color
              )}>
                <Shield className="h-2.5 w-2.5" />
                {rm.label}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav aria-label="التنقل الرئيسي" className="relative flex-1 space-y-0.5 overflow-y-auto py-3 px-2">
        {menuItems.map((item, i) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <RoleGate key={item.id} allowedRoles={item.roles as unknown as AppRole[]}>
              <Button
                variant="ghost"
                onClick={() => onTabChange(item.id)}
                aria-current={isActive ? "page" : undefined}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "relative w-full gap-3 py-2.5 font-medium transition-all duration-200 group",
                  collapsed ? "justify-center px-2" : "justify-start px-3",
                  isActive
                    ? [
                        "bg-gradient-to-l from-amber-500/15 to-emerald-600/15",
                        "text-white",
                        "border border-amber-500/20",
                      ]
                    : [
                        "text-sidebar-foreground/60",
                        "hover:text-white",
                        "hover:bg-white/5",
                        "border border-transparent",
                      ]
                )}
              >
                {/* Active indicator strip */}
                {isActive && (
                  <span className="absolute right-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-full bg-amber-400 shadow-[0_0_8px_hsl(38,80%,60%)]" />
                )}

                <Icon className={cn(
                  "h-5 w-5 shrink-0 transition-all duration-200",
                  isActive ? "text-amber-400" : "text-sidebar-foreground/50 group-hover:text-emerald-400"
                )} />

                {!collapsed && (
                  <span className="transition-all duration-200 text-sm">{item.label}</span>
                )}

                {/* Active dot in collapsed mode */}
                {collapsed && isActive && (
                  <span className="absolute left-1 top-1/2 -translate-y-1/2 h-1.5 w-1.5 rounded-full bg-amber-400" />
                )}
              </Button>
            </RoleGate>
          );
        })}
      </nav>

      {/* Bottom actions */}
      <div className="relative border-t border-[hsl(148_35%_11%)] p-2 space-y-1">
        <Button
          variant="ghost"
          size="sm"
          onClick={signOut}
          className={cn(
            "w-full gap-2 text-red-400/70 hover:text-red-400 hover:bg-red-400/8 transition-all duration-200",
            collapsed ? "justify-center" : "justify-start px-3"
          )}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span className="text-sm">تسجيل الخروج</span>}
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => setCollapsed(!collapsed)}
          className="w-full justify-center text-sidebar-foreground/30 hover:text-sidebar-foreground/70 hover:bg-white/5 transition-all duration-200"
          aria-label={collapsed ? "توسيع الشريط الجانبي" : "طي الشريط الجانبي"}
        >
          {collapsed
            ? <ChevronLeft className="h-4 w-4 transition-transform duration-300" />
            : <ChevronRight className="h-4 w-4 transition-transform duration-300" />
          }
        </Button>
      </div>
    </aside>
  );
}
