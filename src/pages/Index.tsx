import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  MessageSquare,
  Users,
  Clock,
  TrendingUp,
  AlertTriangle,
  Activity,
} from "lucide-react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { KPICard } from "@/components/dashboard/KPICard";
import { SentimentChart } from "@/components/dashboard/SentimentChart";
import { SentimentPieChart } from "@/components/dashboard/SentimentPieChart";
import { ChannelPerformance } from "@/components/dashboard/ChannelPerformance";
import { AlertCard } from "@/components/dashboard/AlertCard";
import { EmployeePerformance } from "@/components/dashboard/EmployeePerformance";
import { SmartAlerts } from "@/components/dashboard/SmartAlerts";
import { SystemHealth } from "@/components/dashboard/SystemHealth";
import { TeamManagement } from "@/components/dashboard/TeamManagement";
import { SettingsPage } from "@/components/dashboard/SettingsPage";
import { ConversationsPage } from "@/components/dashboard/ConversationsPage";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Footer } from "@/components/layout/Footer";
import { SentimentTimeFilter } from "@/components/dashboard/SentimentTimeFilter";
import { CommonProblemsChart } from "@/components/dashboard/CommonProblemsChart";
import { ResponseTimeChart } from "@/components/dashboard/ResponseTimeChart";
import { CustomerSatisfactionTrend } from "@/components/dashboard/CustomerSatisfactionTrend";
import { PeakHoursChart } from "@/components/dashboard/PeakHoursChart";
import { ResolutionRateChart } from "@/components/dashboard/ResolutionRateChart";
import { EmployeeEvaluationList } from "@/components/dashboard/EmployeeEvaluationList";
import { ManagerPeriodicReports } from "@/components/dashboard/ManagerPeriodicReports";



const tabTitles: Record<string, { title: string; subtitle: string }> = {
  dashboard: { title: "لوحة المعلومات", subtitle: "نظرة عامة على أداء خدمة العملاء" },
  conversations: { title: "المحادثات", subtitle: "إدارة محادثات العملاء" },
  analytics: { title: "التحليلات", subtitle: "تحليل البيانات والاتجاهات" },
  evaluation: { title: "تقييم المحادثات", subtitle: "تقييم جودة المحادثات بالذكاء الاصطناعي" },
  performance: { title: "أداء الموظفين", subtitle: "متابعة أداء فريق العمل" },
  alerts: { title: "التنبيهات", subtitle: "التنبيهات والإشعارات الذكية" },
  team: { title: "فريق العمل", subtitle: "إدارة فريق خدمة العملاء" },
  settings: { title: "الإعدادات", subtitle: "إعدادات النظام" },
};

const Index = () => {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [stats, setStats] = useState({
    totalMessages: 0,
    totalMessagesTrend: 0,
    satisfaction: 0,
    satisfactionTrend: 0,
    avgResponseTime: 0,
    avgResponseTimeTrend: 0,
    criticalCases: 0,
    criticalCasesTrend: 0,
  });
  const [recentAlerts, setRecentAlerts] = useState<any[]>([]);
  const currentTabInfo = tabTitles[activeTab] || tabTitles.dashboard;

  useEffect(() => {
    fetchStats();

    // Real-time subscription to refresh stats
    const channel = supabase
      .channel('dashboard-stats')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'conversations' }, () => fetchStats())
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'conversation_messages' }, () => fetchStats())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    const handleNavigation = (e: any) => {
      if (e.detail?.tab) {
        setActiveTab(e.detail.tab);
      }
    };
    window.addEventListener('navigate', handleNavigation);
    return () => window.removeEventListener('navigate', handleNavigation);
  }, []);

  const fetchStats = async () => {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const { data: convs, error } = await supabase
        .from('conversations' as any)
        .select('*');

      if (error || !convs) throw error || new Error("No data");

      if (convs) {
        // --- Calculation for Today ---
        const { count: messageCount } = await supabase
          .from('conversation_messages' as any)
          .select('*', { count: 'exact', head: true })
          .gte('sent_at', today.toISOString());

        const todayConvs = (convs as any[]).filter(c => new Date(c.created_at) >= today);
        const totalMessagesToday = messageCount || 0;

        // --- Calculation for Yesterday ---
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayConvs = (convs as any[]).filter(c => {
          const d = new Date(c.created_at);
          return d >= yesterday && d < today;
        });
        const totalMessagesYesterday = yesterdayConvs.length;
        const msgTrend = totalMessagesYesterday > 0
          ? ((totalMessagesToday - totalMessagesYesterday) / totalMessagesYesterday) * 100
          : totalMessagesToday * 100;

        // --- Satisfaction ---
        const satisfactionScores = (convs as any[]).filter(c => c.satisfaction_score).map(c => c.satisfaction_score);
        const avgSatisfaction = satisfactionScores.length > 0
          ? (satisfactionScores.reduce((a, b) => a + b, 0) / satisfactionScores.length) * 20
          : 85; // Default mock if empty

        // --- Response Time ---
        const responseTimes = (convs as any[]).filter(c => c.response_time_minutes).map(c => c.response_time_minutes);
        const avgResponseTime = responseTimes.length > 0
          ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length
          : 4.2; // Default mock if empty

        // --- Critical Cases ---
        const currentCritical = (convs as any[]).filter(c =>
          (c.sentiment === 'negative' || c.category === 'احتيال') && c.status === 'open'
        ).length;

        const pastCritical = yesterdayConvs.filter(c =>
          (c.sentiment === 'negative' || c.category === 'احتيال') && c.status === 'open'
        ).length;
        const criticalTrend = pastCritical > 0 ? ((currentCritical - pastCritical) / pastCritical) * 100 : 0;

        setStats({
          totalMessages: totalMessagesToday,
          totalMessagesTrend: Math.min(Math.round(msgTrend), 999),
          satisfaction: Math.round(avgSatisfaction),
          satisfactionTrend: 2.1,
          avgResponseTime: Number(avgResponseTime.toFixed(1)),
          avgResponseTimeTrend: -5.4,
          criticalCases: currentCritical,
          criticalCasesTrend: Math.round(criticalTrend),
        });
      }

      // جلب آخر 4 محادثات لعرضها في الرسائل الأخيرة
      const { data: recentConvs } = await supabase
        .from('conversations' as any)
        .select('id, customer_name, customer_phone, channel, sentiment, created_at, conversation_messages(content, sent_at)')
        .order('created_at', { ascending: false })
        .limit(4);

      if (recentConvs) {
        const mapped = (recentConvs as any[]).map(c => {
          const msgs = (c.conversation_messages || []).sort(
            (a: any, b: any) => new Date(b.sent_at).getTime() - new Date(a.sent_at).getTime()
          );
          const lastMsg = msgs[0]?.content || "لا توجد رسائل";
          const diffMs = Date.now() - new Date(c.created_at).getTime();
          const diffMins = Math.floor(diffMs / 60000);
          const timeAgo = diffMins < 60 ? `منذ ${diffMins} دقيقة` :
            diffMins < 1440 ? `منذ ${Math.floor(diffMins / 60)} ساعة` : `منذ ${Math.floor(diffMins / 1440)} يوم`;

          return {
            customerName: c.customer_name || c.customer_phone || "عميل",
            message: lastMsg,
            time: timeAgo,
            channel: (c.channel || "whatsapp"),
            sentiment: (c.sentiment?.toLowerCase() || "neutral"),
            isUrgent: c.sentiment?.toLowerCase() === "negative",
          };
        });
        setRecentAlerts(mapped);
      }
    } catch (err) {
      console.error("Error fetching stats:", err);
    }
  };

  return (
    <div className="flex min-h-screen bg-background text-right" dir="rtl">
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />

      <div className="flex flex-1 flex-col">
        <Header title={currentTabInfo.title} subtitle={currentTabInfo.subtitle} onTabChange={setActiveTab} />

        <main className="flex-1 overflow-auto p-6">
          {activeTab === "dashboard" && <DashboardContent stats={stats} recentAlerts={recentAlerts} />}
          {activeTab === "analytics" && <AnalyticsContent stats={stats} />}
          {activeTab === "evaluation" && <EmployeeEvaluationList />}
          {activeTab === "performance" && <EmployeePerformance />}
          {activeTab === "alerts" && <SmartAlerts />}
          {activeTab === "conversations" && <ConversationsPage />}
          {activeTab === "team" && <TeamManagement />}
          {activeTab === "settings" && <SettingsPage />}
        </main>

        <SystemHealth className="mx-6 mb-4" />
        <Footer />
      </div>
    </div>
  );
};

function DashboardContent({ stats, recentAlerts }: { stats: any; recentAlerts: any[] }) {
  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-right">
        <KPICard
          title="إجمالي الرسائل اليوم"
          value={stats.totalMessages}
          subtitle="محادثة نشطة"
          icon={MessageSquare}
          trend={{ value: Math.abs(stats.totalMessagesTrend), isPositive: stats.totalMessagesTrend >= 0 }}
        />
        <KPICard
          title="معدل رضا العملاء"
          value={`${stats.satisfaction}%`}
          subtitle="الأسبوع الحالي"
          icon={TrendingUp}
          trend={{ value: stats.satisfactionTrend, isPositive: true }}
          variant="positive"
        />
        <KPICard
          title="متوسط وقت الاستجابة"
          value={stats.avgResponseTime}
          subtitle="دقيقة"
          icon={Clock}
          trend={{ value: Math.abs(stats.avgResponseTimeTrend), isPositive: stats.avgResponseTimeTrend <= 0 }}
        />
        <KPICard
          title="الحالات الحرجة"
          value={stats.criticalCases}
          subtitle="تحتاج متابعة"
          icon={AlertTriangle}
          trend={{ value: Math.abs(stats.criticalCasesTrend), isPositive: stats.criticalCasesTrend <= 0 }}
          variant="danger"
        />
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <SentimentChart />
        </div>
        <SentimentPieChart />
      </div>

      {/* Alerts & Channel Performance */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-border bg-card shadow-card">
          <div className="border-b border-border p-5">
            <h3 className="text-lg font-bold">الرسائل الأخيرة</h3>
            <p className="text-sm text-muted-foreground">آخر المحادثات الواردة</p>
          </div>
          <div className="space-y-3 p-5">
            {recentAlerts.map((alert, index) => (
              <AlertCard key={index} {...alert} />
            ))}
          </div>
        </div>

        <ChannelPerformance />
      </div>
    </div>
  );
}

function AnalyticsContent({ stats }: { stats: any }) {
  return (
    <div className="space-y-6">
      <ManagerPeriodicReports />
      <Tabs defaultValue="sentiment" className="w-full">
        <TabsList className="mb-6 w-full justify-start">
          <TabsTrigger value="sentiment">تحليل المشاعر</TabsTrigger>
          <TabsTrigger value="problems">المشاكل الشائعة</TabsTrigger>
          <TabsTrigger value="performance">الأداء</TabsTrigger>
          <TabsTrigger value="benchmark">المقارنة المعيارية</TabsTrigger>
        </TabsList>

        <TabsContent value="sentiment" className="space-y-6">
          {/* Sentiment with Time Filter */}
          <SentimentTimeFilter />

          {/* Original Charts */}
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <SentimentChart />
            </div>
            <SentimentPieChart />
          </div>
          <ChannelPerformance />
        </TabsContent>

        <TabsContent value="problems" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <CommonProblemsChart />
            <ResolutionRateChart />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <ResponseTimeChart />
            <PeakHoursChart />
          </div>
        </TabsContent>

        <TabsContent value="performance" className="space-y-6">
          <CustomerSatisfactionTrend />
          <div className="grid gap-6 lg:grid-cols-2">
            <EmployeePerformance />
            <SmartAlerts />
          </div>
        </TabsContent>

        <TabsContent value="benchmark">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { label: "متوسط وقت الاستجابة", yours: stats.avgResponseTime, industry: 5, unit: "د", isGood: stats.avgResponseTime <= 5 },
              { label: "رضا العملاء", yours: stats.satisfaction, industry: 75, unit: "%", isGood: stats.satisfaction >= 75 },
              { label: "معدل الحل من أول تواصل", yours: 68, industry: 70, unit: "%", isGood: false },
            ].map((item) => (
              <div key={item.label} className="rounded-lg border border-border bg-card p-5">
                <h4 className="font-bold mb-4">{item.label}</h4>
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-muted-foreground">أداؤك</span>
                      <span className={`font-bold ${item.isGood ? 'text-positive' : 'text-negative'}`}>
                        {item.yours}{item.unit}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-muted">
                      <div
                        className={`h-2 rounded-full ${item.isGood ? 'bg-positive' : 'bg-negative'}`}
                        style={{ width: `${Math.min((item.yours / (item.industry * 1.5)) * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-muted-foreground">المعيار الصناعي</span>
                      <span className="font-bold text-muted-foreground">{item.industry}{item.unit}</span>
                    </div>
                    <div className="h-2 rounded-full bg-muted">
                      <div
                        className="h-2 rounded-full bg-primary/40"
                        style={{ width: `${Math.min((item.industry / (item.industry * 1.5)) * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                  <p className={`text-xs font-medium mt-2 ${item.isGood ? 'text-positive' : 'text-secondary-foreground'}`}>
                    {item.isGood ? '✅ أداء ممتاز - فوق المعيار' : '⚠️ يحتاج تحسين'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default Index;
