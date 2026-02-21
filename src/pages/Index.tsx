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


const recentAlerts = [
  {
    customerName: "محمد أحمد",
    message: "لقد انتظرت أكثر من ساعة ولم أتلق أي رد! هذا غير مقبول من بنك بهذا الحجم.",
    time: "منذ 5 دقائق",
    channel: "whatsapp" as const,
    sentiment: "negative" as const,
    isUrgent: true,
  },
  {
    customerName: "فاطمة علي",
    message: "شكراً جزيلاً على المساعدة السريعة، تم حل مشكلتي بالكامل!",
    time: "منذ 12 دقيقة",
    channel: "facebook" as const,
    sentiment: "positive" as const,
    isUrgent: false,
  },
  {
    customerName: "أحمد حسين",
    message: "أريد الاستفسار عن رسوم التحويل الدولي",
    time: "منذ 18 دقيقة",
    channel: "livechat" as const,
    sentiment: "neutral" as const,
    isUrgent: false,
  },
  {
    customerName: "سلمى كريم",
    message: "المشكلة لم تُحل بعد والتطبيق لا يعمل بشكل صحيح",
    time: "منذ 25 دقيقة",
    channel: "whatsapp" as const,
    sentiment: "negative" as const,
    isUrgent: true,
  },
];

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
    satisfaction: 0,
    avgResponseTime: 0,
    criticalCases: 0,
  });
  const currentTabInfo = tabTitles[activeTab] || tabTitles.dashboard;

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const { data, error } = await supabase
        .from('conversations' as any)
        .select('*');

      if (error || !data) throw error || new Error("No data");
      const convs = data as any[];

      if (convs) {
        const todayConvs = convs.filter(c => new Date(c.created_at) >= today);
        const totalMessages = todayConvs.length;

        const satisfactionScores = convs.filter(c => c.satisfaction_score).map(c => c.satisfaction_score);
        const avgSatisfaction = satisfactionScores.length > 0
          ? (satisfactionScores.reduce((a, b) => a + b, 0) / satisfactionScores.length) * 20 // Convert 5 to 100%
          : 0;

        const responseTimes = convs.filter(c => c.response_time_minutes).map(c => c.response_time_minutes);
        const avgResponseTime = responseTimes.length > 0
          ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length
          : 0;

        const criticalCases = convs.filter(c => c.sentiment === 'negative' && c.status === 'open').length;

        setStats({
          totalMessages,
          satisfaction: Math.round(avgSatisfaction),
          avgResponseTime: Number(avgResponseTime.toFixed(1)),
          criticalCases,
        });
      }
    } catch (err) {
      console.error("Error fetching stats:", err);
    }
  };

  return (
    <div className="flex min-h-screen bg-background text-right" dir="rtl">
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />

      <div className="flex flex-1 flex-col">
        <Header title={currentTabInfo.title} subtitle={currentTabInfo.subtitle} />

        <main className="flex-1 overflow-auto p-6">
          {activeTab === "dashboard" && <DashboardContent stats={stats} />}
          {activeTab === "analytics" && <AnalyticsContent />}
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

function DashboardContent({ stats }: { stats: any }) {
  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-right">
        <KPICard
          title="إجمالي الرسائل اليوم"
          value={stats.totalMessages}
          subtitle="محادثة نشطة"
          icon={MessageSquare}
          trend={{ value: 12, isPositive: true }}
        />
        <KPICard
          title="معدل رضا العملاء"
          value={`${stats.satisfaction}%`}
          subtitle="الأسبوع الحالي"
          icon={TrendingUp}
          trend={{ value: 5, isPositive: true }}
          variant="positive"
        />
        <KPICard
          title="متوسط وقت الاستجابة"
          value={stats.avgResponseTime}
          subtitle="دقيقة"
          icon={Clock}
          trend={{ value: 8, isPositive: true }}
        />
        <KPICard
          title="الحالات الحرجة"
          value={stats.criticalCases}
          subtitle="تحتاج متابعة"
          icon={AlertTriangle}
          trend={{ value: 2, isPositive: false }}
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

function AnalyticsContent() {
  return (
    <div className="space-y-6">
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
          <div className="rounded-lg border border-border bg-card p-8 text-center">
            <Activity className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-bold">المقارنة المعيارية</h3>
            <p className="mt-2 text-muted-foreground">
              قارن أداء خدمة العملاء مع المعايير الصناعية
            </p>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default Index;
