import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  fetchConversations,
  fetchRecentMessages,
  computeResponseGaps,
  satisfactionPercent,
  sentimentOf,
  average,
} from "@/lib/dashboardData";
import {
  MessageSquare,
  Clock,
  TrendingUp,
  AlertTriangle,
  Sun,
  Sunset,
  Moon,
  CheckCircle2,
  AlertCircle,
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
import { KnowledgeBasePage } from "@/components/dashboard/KnowledgeBasePage";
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
import { DailySummaryCard } from "@/components/dashboard/DailySummaryCard";
import { ModelMetricsPage } from "@/components/dashboard/ModelMetricsPage";
import { useTranslation } from "react-i18next";

const Index = () => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [openConversationId, setOpenConversationId] = useState<string | null>(null);
  const [stats, setStats] = useState({
    totalMessages: 0,
    totalMessagesTrend: 0,
    satisfaction: 0,
    satisfactionIsReal: false,
    satisfactionTrend: 0,
    avgResponseTime: 0,
    avgResponseTimeTrend: 0,
    criticalCases: 0,
    criticalCasesTrend: 0,
    resolutionRate: 0,
  });
  const [sentimentData, setSentimentData] = useState<any[]>([]);
  const [recentAlerts, setRecentAlerts] = useState<any[]>([]);
  const currentTabInfo = { title: t(`tabs.${activeTab}.title`), subtitle: t(`tabs.${activeTab}.subtitle`) };

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    fetchStats();

    // Real-time subscription — debounced to avoid hammering the DB
    const debouncedFetch = () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => fetchStats(), 5000);
    };

    const channel = supabase
      .channel('dashboard-stats')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'conversations' }, debouncedFetch)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'conversation_messages' }, debouncedFetch)
      .subscribe();

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    const handleNavigation = (e: any) => {
      if (e.detail?.tab) {
        setActiveTab(e.detail.tab);
      }
      if (e.detail?.conversationId) {
        setOpenConversationId(e.detail.conversationId);
      }
    };
    window.addEventListener('navigate', handleNavigation);
    return () => window.removeEventListener('navigate', handleNavigation);
  }, []);

  const fetchStats = async () => {
    try {
      // بيانات حقيقية 100% من قاعدة البيانات — بلا أي أرقام افتراضية
      const [convs, messages] = await Promise.all([
        fetchConversations(true),
        fetchRecentMessages(true),
      ]);

      const now = Date.now();
      const oneDayAgo = new Date(now - 24 * 60 * 60 * 1000);
      const twoDaysAgo = new Date(now - 48 * 60 * 60 * 1000);
      const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
      const twoWeeksAgo = new Date(now - 14 * 24 * 60 * 60 * 1000);

      // اليوم الفعلي (منتصف الليل حتى الآن) بتوقيت المتصفح — يطابق تسمية "اليوم" في البطاقة،
      // بعكس نافذة الـ 24 ساعة المتحركة اللي كانت بتحسب آخر يوم كامل بالساعات مش اليوم التقويمي
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const yesterdayStart = new Date(todayStart);
      yesterdayStart.setDate(yesterdayStart.getDate() - 1);

      // --- الرسائل: اليوم التقويمي مقابل أمس ---
      const totalMessagesToday = messages.filter(m => new Date(m.sent_at) >= todayStart).length;
      const totalMessagesYesterday = messages.filter(m => {
        const d = new Date(m.sent_at);
        return d >= yesterdayStart && d < todayStart;
      }).length;
      const msgTrend = totalMessagesYesterday > 0
        ? ((totalMessagesToday - totalMessagesYesterday) / totalMessagesYesterday) * 100
        : (totalMessagesToday > 0 ? 100 : 0);

      // --- الرضا: الأسبوع الحالي مقابل السابق (CSAT حقيقي أولاً ثم تقدير AI) ---
      const satThisWeek: number[] = [];
      const satPrevWeek: number[] = [];
      const satAll: number[] = [];
      let satisfactionIsReal = false;
      for (const c of convs) {
        const sat = satisfactionPercent(c);
        if (sat === null) continue;
        const isCsat = typeof c.metadata?.csat_score === 'number';
        satAll.push(sat);
        const d = new Date(c.created_at);
        if (d >= weekAgo) {
          satThisWeek.push(sat);
          if (isCsat) satisfactionIsReal = true;
        } else if (d >= twoWeeksAgo) {
          satPrevWeek.push(sat);
        }
      }
      const satCurrent = average(satThisWeek) ?? average(satAll);
      const satPrev = average(satPrevWeek);
      const satisfaction = satCurrent === null ? 0 : Math.round(satCurrent);
      const satisfactionTrend = satCurrent !== null && satPrev !== null
        ? Number((satCurrent - satPrev).toFixed(1))
        : 0;

      // --- وقت الاستجابة الفعلي: فجوة أول رد لكل محادثة ---
      const gaps = computeResponseGaps(messages);
      const gapsToday = gaps.filter(g => g.customerAt >= oneDayAgo).map(g => g.minutes);
      const gapsPrev = gaps.filter(g => g.customerAt >= twoDaysAgo && g.customerAt < oneDayAgo).map(g => g.minutes);
      const avgToday = average(gapsToday) ?? average(gaps.map(g => g.minutes));
      const avgPrev = average(gapsPrev);
      const avgResponseTime = avgToday === null ? 0 : Number(avgToday.toFixed(1));
      const avgResponseTimeTrend = avgToday !== null && avgPrev !== null && avgPrev > 0
        ? Math.round(((avgToday - avgPrev) / avgPrev) * 100)
        : 0;

      // --- الحالات الحرجة ---
      const isCritical = (c: any) =>
        (c.sentiment?.toLowerCase() === 'negative' || c.category === 'احتيال') && c.status === 'open';
      const currentCritical = convs.filter(c => isCritical(c) && new Date(c.created_at) >= oneDayAgo).length;
      const pastCritical = convs.filter(c => {
        const d = new Date(c.created_at);
        return isCritical(c) && d >= twoDaysAgo && d < oneDayAgo;
      }).length;
      const criticalTrend = pastCritical > 0
        ? ((currentCritical - pastCritical) / pastCritical) * 100
        : (currentCritical > 0 ? 100 : 0);

      // --- معدل الحل (للمقارنة المعيارية) ---
      const resolutionRate = convs.length > 0
        ? Math.round((convs.filter(c => c.status === 'resolved').length / convs.length) * 100)
        : 0;

      setStats({
        totalMessages: totalMessagesToday,
        totalMessagesTrend: Math.round(msgTrend),
        satisfaction,
        satisfactionIsReal,
        satisfactionTrend,
        avgResponseTime,
        avgResponseTimeTrend,
        criticalCases: currentCritical,
        criticalCasesTrend: Math.round(criticalTrend),
        resolutionRate,
      });

      // ⚡ توزيع المشاعر الحقيقي للرسم الدائري (بلا توزيع افتراضي)
      const counts = { positive: 0, neutral: 0, negative: 0 };
      for (const c of convs) counts[sentimentOf(c)]++;

      setSentimentData([
        { name: "Positive", value: counts.positive, color: "hsl(145, 65%, 42%)" },
        { name: "Neutral", value: counts.neutral, color: "hsl(45, 85%, 55%)" },
        { name: "Negative", value: counts.negative, color: "hsl(0, 75%, 55%)" },
      ]);

      // ⚡ جلب آخر 4 محادثات بحقول محددة فقط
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
          const lastMsg = msgs[0]?.content || "No messages";
          const diffMs = Date.now() - new Date(c.created_at).getTime();
          const diffMins = Math.floor(diffMs / 60000);
          const timeAgo = diffMins < 60 ? `${diffMins} minutes ago` :
            diffMins < 1440 ? `${Math.floor(diffMins / 60)} hours ago` : `${Math.floor(diffMins / 1440)} days ago`;

          return {
            conversationId: c.id,
            customerName: c.customer_name || c.customer_phone || "Customer",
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
    <div className="flex min-h-screen gradient-mesh text-right" dir="rtl">
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />

      <div className="flex flex-1 flex-col min-w-0">
        <Header title={currentTabInfo.title} subtitle={currentTabInfo.subtitle} onTabChange={setActiveTab} />

        <main className="flex-1 overflow-auto p-5 lg:p-6">
          {activeTab === "dashboard" && (
            <DashboardContent
              stats={stats}
              recentAlerts={recentAlerts}
              sentimentData={sentimentData}
            />
          )}
          {activeTab === "analytics" && <AnalyticsContent stats={stats} />}
          {activeTab === "evaluation" && <EmployeeEvaluationList />}
          {activeTab === "performance" && <EmployeePerformance />}
          {activeTab === "alerts" && <SmartAlerts />}
          {activeTab === "conversations" && (
            <ConversationsPage
              openConversationId={openConversationId}
              onConversationOpened={() => setOpenConversationId(null)}
            />
          )}
          {activeTab === "knowledge" && <KnowledgeBasePage />}
          {activeTab === "team" && <TeamManagement />}
          {activeTab === "settings" && <SettingsPage />}
        </main>

        <SystemHealth className="mx-6 mb-4" />
        <Footer />
      </div>
    </div>
  );
};

function DashboardContent({ stats, recentAlerts, sentimentData }: { stats: any; recentAlerts: any[]; sentimentData: any[] }) {
  const { t, i18n } = useTranslation();
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? t("dashboard.greetingMorning") : hour < 18 ? t("dashboard.greetingEvening") : t("dashboard.greetingNight");
  const GreetingIcon = hour < 12 ? Sun : hour < 18 ? Sunset : Moon;
  const dateStr = now.toLocaleDateString(i18n.language === "en" ? "en-US" : "en-US", { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div className="space-y-6">
      {/* ── WELCOME HERO BANNER ── */}
      <div className="hero-banner relative overflow-hidden rounded-3xl">
        <div className="absolute inset-0 pointer-events-none opacity-[0.05]"
          style={{ backgroundImage: "radial-gradient(hsl(212 100% 85%) 1px, transparent 1px)", backgroundSize: "24px 24px" }} />
        <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full"
          style={{ background: "radial-gradient(circle, hsl(212,90%,35%) 0%, transparent 60%)", opacity: 0.28 }} />
        <div className="pointer-events-none absolute -bottom-12 left-1/4 h-52 w-52 rounded-full"
          style={{ background: "radial-gradient(circle, hsl(3,75%,58%) 0%, transparent 65%)", opacity: 0.18 }} />
        <div className="relative z-10 px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="text-white/60 text-sm font-medium mb-1 flex items-center gap-1.5">
              <GreetingIcon className="h-4 w-4 text-amber-300" aria-hidden="true" />
              {greeting}
            </p>
            <h2 className="text-2xl font-black text-white tracking-tight">{t("dashboard.heroTitle")}</h2>
            <p className="text-white/55 text-sm mt-1">{dateStr}</p>
          </div>
          <div className="flex items-center gap-2.5 bg-emerald-500/20 border border-emerald-400/30 rounded-2xl px-4 py-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 flex-shrink-0 animate-pulse" />
            <span className="text-emerald-300 text-sm font-bold">{t("dashboard.systemHealthy")}</span>
          </div>
        </div>
      </div>

      {/* الملخص اليومي الذكي — للمدير/المسؤول */}
      <DailySummaryCard />

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-right">
        <KPICard
          title={t("dashboard.kpiMessages")}
          value={stats.totalMessages}
          subtitle={t("dashboard.kpiMessagesSub")}
          icon={MessageSquare}
          trend={{ value: Math.abs(stats.totalMessagesTrend), isPositive: stats.totalMessagesTrend >= 0 }}
        />
        <KPICard
          title={t("dashboard.kpiSatisfaction")}
          value={`${stats.satisfaction}%`}
          subtitle={stats.satisfactionIsReal ? t("dashboard.kpiSatisfactionReal") : t("dashboard.kpiSatisfactionSub")}
          icon={TrendingUp}
          trend={{ value: Math.abs(stats.satisfactionTrend), isPositive: stats.satisfactionTrend >= 0 }}
          variant="positive"
        />
        <KPICard
          title={t("dashboard.kpiResponseTime")}
          value={stats.avgResponseTime}
          subtitle={t("dashboard.kpiResponseTimeSub")}
          icon={Clock}
          trend={{ value: Math.abs(stats.avgResponseTimeTrend), isPositive: stats.avgResponseTimeTrend <= 0 }}
        />
        <KPICard
          title={t("dashboard.kpiCritical")}
          value={stats.criticalCases}
          subtitle={t("dashboard.kpiCriticalSub")}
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
        <SentimentPieChart data={sentimentData} />
      </div>

      {/* Alerts & Channel Performance */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
          <div className="border-b border-border px-5 py-4 flex items-center gap-3 bg-gradient-to-l from-primary/5 to-transparent">
            <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
            <div>
              <h3 className="text-base font-bold">{t("dashboard.recentMessages")}</h3>
              <p className="text-xs text-muted-foreground mt-0.5">{t("dashboard.recentMessagesSub")}</p>
            </div>
          </div>
          <div className="space-y-2 p-4">
            {recentAlerts.map((alert, index) => (
              <AlertCard
                key={index}
                {...alert}
                onClick={() => window.dispatchEvent(new CustomEvent('navigate', {
                  detail: { tab: 'conversations', conversationId: alert.conversationId || undefined }
                }))}
              />
            ))}
          </div>
        </div>

        <ChannelPerformance />
      </div>
    </div>
  );
}

function AnalyticsContent({ stats }: { stats: any }) {
  const { t } = useTranslation();
  return (
    <div className="space-y-6">
      <ManagerPeriodicReports />
      <Tabs defaultValue="sentiment" className="w-full">
        <TabsList className="mb-6 w-full justify-start">
          <TabsTrigger value="sentiment">{t("analyticsTabs.sentiment")}</TabsTrigger>
          <TabsTrigger value="problems">{t("analyticsTabs.problems")}</TabsTrigger>
          <TabsTrigger value="performance">{t("analyticsTabs.performance")}</TabsTrigger>
          <TabsTrigger value="benchmark">{t("analyticsTabs.benchmark")}</TabsTrigger>
          <TabsTrigger value="models">{t("analyticsTabs.models")}</TabsTrigger>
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

        <TabsContent value="models">
          <ModelMetricsPage />
        </TabsContent>

        <TabsContent value="benchmark">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { label: t("benchmark.avgResponseTime"), yours: stats.avgResponseTime, industry: 5, unit: "min", isGood: stats.avgResponseTime <= 5 },
              { label: t("benchmark.satisfaction"), yours: stats.satisfaction, industry: 75, unit: "%", isGood: stats.satisfaction >= 75 },
              { label: t("benchmark.resolutionRate"), yours: stats.resolutionRate, industry: 70, unit: "%", isGood: stats.resolutionRate >= 70 },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl border border-border bg-card p-5 shadow-card">
                <h4 className="font-bold mb-4">{item.label}</h4>
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-muted-foreground">{t("benchmark.yourPerformance")}</span>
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
                      <span className="text-muted-foreground">{t("benchmark.industryStandard")}</span>
                      <span className="font-bold text-muted-foreground">{item.industry}{item.unit}</span>
                    </div>
                    <div className="h-2 rounded-full bg-muted">
                      <div
                        className="h-2 rounded-full bg-primary/40"
                        style={{ width: `${Math.min((item.industry / (item.industry * 1.5)) * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                  <p className={`flex items-center gap-1.5 text-xs font-medium mt-2 ${item.isGood ? 'text-positive' : 'text-secondary-foreground'}`}>
                    {item.isGood
                      ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      : <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                    {item.isGood ? t("benchmark.excellent") : t("benchmark.needsImprovement")}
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
