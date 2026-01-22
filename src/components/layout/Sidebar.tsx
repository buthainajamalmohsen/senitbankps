import { useState } from "react";
import {
  LayoutDashboard,
  MessageSquare,
  BarChart3,
  Users,
  Settings,
  Bell,
  Brain,
  TrendingUp,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import pibLogo from "@/assets/pib-logo.jpg";

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const menuItems = [
  { id: "dashboard", label: "لوحة المعلومات", icon: LayoutDashboard },
  { id: "conversations", label: "المحادثات", icon: MessageSquare },
  { id: "analytics", label: "التحليلات", icon: BarChart3 },
  { id: "evaluation", label: "تقييم المحادثات", icon: Brain },
  { id: "performance", label: "أداء الموظفين", icon: TrendingUp },
  { id: "alerts", label: "التنبيهات", icon: AlertTriangle },
  { id: "team", label: "فريق العمل", icon: Users },
  { id: "settings", label: "الإعدادات", icon: Settings },
];

export function Sidebar({ activeTab, onTabChange }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={cn(
        "flex h-screen flex-col border-l border-border bg-sidebar transition-all duration-300",
        collapsed ? "w-[72px]" : "w-[260px]"
      )}
    >
      {/* Logo & Brand */}
      <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-4">
        {!collapsed && (
          <div className="flex items-center gap-3">
            <img src={pibLogo} alt="PIB Logo" className="h-10 w-10 object-contain" />
            <div>
              <h1 className="text-base font-bold text-sidebar-foreground">SentiBank</h1>
              <p className="text-xs text-muted-foreground">البنك الإسلامي الفلسطيني</p>
            </div>
          </div>
        )}
        {collapsed && (
          <img src={pibLogo} alt="PIB Logo" className="mx-auto h-10 w-10 object-contain" />
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 p-3">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <Button
              key={item.id}
              variant="ghost"
              onClick={() => onTabChange(item.id)}
              className={cn(
                "w-full justify-start gap-3 px-3 py-2.5 font-medium transition-all",
                collapsed && "justify-center px-2",
                isActive
                  ? "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90"
                  : "text-sidebar-foreground hover:bg-sidebar-accent"
              )}
            >
              <Icon className={cn("h-5 w-5 shrink-0", isActive && "text-current")} />
              {!collapsed && <span>{item.label}</span>}
            </Button>
          );
        })}
      </nav>

      {/* Collapse Toggle */}
      <div className="border-t border-sidebar-border p-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setCollapsed(!collapsed)}
          className="w-full justify-center text-muted-foreground hover:text-foreground"
        >
          {collapsed ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </Button>
      </div>
    </aside>
  );
}
