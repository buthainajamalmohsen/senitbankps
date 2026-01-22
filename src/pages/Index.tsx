import { useState } from "react";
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
import { ConversationEvaluation } from "@/components/dashboard/ConversationEvaluation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Footer } from "@/components/layout/Footer";

const sampleEvaluation = {
  overallScore: 87,
  serviceQuality: 92,
  customerSatisfaction: 85,
  professionalism: 90,
  empathy: 78,
  problemResolution: 88,
  strengths: [
    "سرعة الاستجابة للعميل خلال دقيقتين",
    "استخدام لغة مهنية ومهذبة طوال المحادثة",
    "تقديم حل شامل للمشكلة",
  ],
  weaknesses: [
    "يمكن تحسين التعاطف مع مشاعر العميل",
    "لم يتم المتابعة للتأكد من رضا العميل",
  ],
  recommendations: [
    "استخدام عبارات التعاطف مثل 'أتفهم إحباطك' في بداية المحادثة",
    "إضافة سؤال متابعة في نهاية المحادثة للتأكد من حل المشكلة",
    "تقديم قنوات تواصل إضافية للعميل في حالة الحاجة",
  ],
  employeeName: "سارة خليل",
  conversationTime: "اليوم 10:45 ص",
};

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
  const currentTabInfo = tabTitles[activeTab] || tabTitles.dashboard;

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />

      <div className="flex flex-1 flex-col">
        <Header title={currentTabInfo.title} subtitle={currentTabInfo.subtitle} />

        <main className="flex-1 overflow-auto p-6">
          {activeTab === "dashboard" && <DashboardContent />}
          {activeTab === "analytics" && <AnalyticsContent />}
          {activeTab === "evaluation" && (
            <div className="rounded-lg border border-border bg-card p-6 shadow-card">
              <ConversationEvaluation evaluation={sampleEvaluation} />
            </div>
          )}
          {activeTab === "performance" && <EmployeePerformance />}
          {activeTab === "alerts" && <SmartAlerts />}
          {activeTab === "conversations" && <ConversationsPlaceholder />}
          {activeTab === "team" && <TeamPlaceholder />}
          {activeTab === "settings" && <SettingsPlaceholder />}
        </main>

        <SystemHealth className="mx-6 mb-4" />
        <Footer />
      </div>
    </div>
  );
};

function DashboardContent() {
  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KPICard
          title="إجمالي الرسائل اليوم"
          value="248"
          subtitle="محادثة نشطة"
          icon={MessageSquare}
          trend={{ value: 12, isPositive: true }}
        />
        <KPICard
          title="معدل رضا العملاء"
          value="87%"
          subtitle="الأسبوع الحالي"
          icon={TrendingUp}
          trend={{ value: 5, isPositive: true }}
          variant="positive"
        />
        <KPICard
          title="متوسط وقت الاستجابة"
          value="2.8"
          subtitle="دقيقة"
          icon={Clock}
          trend={{ value: 8, isPositive: true }}
        />
        <KPICard
          title="الحالات الحرجة"
          value="4"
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
          <TabsTrigger value="advanced">الإحصائيات المتقدمة</TabsTrigger>
          <TabsTrigger value="benchmark">المقارنة المعيارية</TabsTrigger>
        </TabsList>

        <TabsContent value="sentiment" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <SentimentChart />
            </div>
            <SentimentPieChart />
          </div>
          <ChannelPerformance />
        </TabsContent>

        <TabsContent value="advanced">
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

function ConversationsPlaceholder() {
  return (
    <div className="flex h-[400px] items-center justify-center rounded-lg border border-border bg-card">
      <div className="text-center">
        <MessageSquare className="mx-auto h-12 w-12 text-muted-foreground" />
        <h3 className="mt-4 text-lg font-bold">إدارة المحادثات</h3>
        <p className="mt-2 text-muted-foreground">
          استعرض وإدارة جميع محادثات العملاء من مكان واحد
        </p>
      </div>
    </div>
  );
}

function TeamPlaceholder() {
  return (
    <div className="flex h-[400px] items-center justify-center rounded-lg border border-border bg-card">
      <div className="text-center">
        <Users className="mx-auto h-12 w-12 text-muted-foreground" />
        <h3 className="mt-4 text-lg font-bold">إدارة فريق العمل</h3>
        <p className="mt-2 text-muted-foreground">
          إدارة أعضاء الفريق وتوزيع المهام
        </p>
      </div>
    </div>
  );
}

function SettingsPlaceholder() {
  return (
    <div className="flex h-[400px] items-center justify-center rounded-lg border border-border bg-card">
      <div className="text-center">
        <Activity className="mx-auto h-12 w-12 text-muted-foreground" />
        <h3 className="mt-4 text-lg font-bold">إعدادات النظام</h3>
        <p className="mt-2 text-muted-foreground">
          تخصيص إعدادات النظام والتنبيهات
        </p>
      </div>
    </div>
  );
}

export default Index;
