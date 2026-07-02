import { useState, useEffect } from "react";
import {
  Bell,
  Moon,
  Globe,
  Shield,
  Database,
  Palette,
  Mail,
  MessageSquare,
  Clock,
  Save,
  Loader2,
  CheckCircle,
  ArchiveX,
  AlertTriangle,
  History,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

// مفاتيح الإعدادات في system_settings
const SETTINGS_KEY = "dashboard_settings";

interface DashboardSettings {
  notifications: {
    urgentAlerts: boolean;
    newMessages: boolean;
    dailyReport: boolean;
    weeklyReport: boolean;
    soundEnabled: boolean;
    emailNotifications: boolean;
    reportEmail: string;
  };
  system: {
    language: string;
    responseTimeThreshold: number;
    negativeSentimentThreshold: number;
    autoAssignConversations: boolean;
    aiEvaluationEnabled: boolean;
  };
  appearance: {
    fontSize: string;
    density: string;
  };
}

const defaultSettings: DashboardSettings = {
  notifications: {
    urgentAlerts: true,
    newMessages: true,
    dailyReport: true,
    weeklyReport: false,
    soundEnabled: true,
    emailNotifications: true,
    reportEmail: "admin@pib.ps",
  },
  system: {
    language: "ar",
    responseTimeThreshold: 5,
    negativeSentimentThreshold: 30,
    autoAssignConversations: true,
    aiEvaluationEnabled: true,
  },
  appearance: {
    fontSize: "medium",
    density: "comfortable",
  },
};

export function SettingsPage() {
  const { toast } = useToast();
  const [settings, setSettings] = useState<DashboardSettings>(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedRecently, setSavedRecently] = useState(false);
  const [periodLabel, setPeriodLabel] = useState("");
  const [closingPeriod, setClosingPeriod] = useState(false);
  const [snapshots, setSnapshots] = useState<any[]>([]);
  const [loadingSnapshots, setLoadingSnapshots] = useState(false);

  const fetchSnapshots = async () => {
    setLoadingSnapshots(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
      const res = await fetch(`${API_URL}/api/snapshots`, {
        headers: { Authorization: `Bearer ${session?.access_token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setSnapshots(data.snapshots || []);
      }
    } catch (e) { console.error(e); }
    finally { setLoadingSnapshots(false); }
  };

  useEffect(() => { fetchSnapshots(); }, []);

  const handleClosePeriod = async () => {
    if (!periodLabel.trim()) {
      toast({ title: "خطأ", description: "أدخل اسم الدورة أولاً", variant: "destructive" });
      return;
    }
    if (!confirm(`هل أنت متأكد من إغلاق الدورة "${periodLabel}"؟\nسيتم حفظ الإحصائيات وأرشفة جميع المحادثات.`)) return;

    setClosingPeriod(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
      const res = await fetch(`${API_URL}/api/close-period`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
        body: JSON.stringify({ periodLabel: periodLabel.trim() })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast({ title: "✅ تم إغلاق الدورة", description: `تم أرشفة ${data.archived} محادثة وحفظ الإحصائيات` });
      setPeriodLabel("");
      fetchSnapshots();
    } catch (e: any) {
      toast({ title: "خطأ", description: e.message, variant: "destructive" });
    } finally {
      setClosingPeriod(false);
    }
  };

  // ─── Load settings from Supabase ───
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const { data, error } = await (supabase as any)
          .from("system_settings")
          .select("value")
          .eq("key", SETTINGS_KEY)
          .single();

        if (data?.value) {
          // دمج مع الإعدادات الافتراضية لضمان وجود كل المفاتيح
          setSettings((prev) => ({
            notifications: { ...prev.notifications, ...(data.value as any).notifications },
            system: { ...prev.system, ...(data.value as any).system },
            appearance: { ...prev.appearance, ...(data.value as any).appearance },
          }));
        }
      } catch (err) {
        console.log("Settings not found - using defaults");
      } finally {
        setLoading(false);
      }
    };

    loadSettings();
  }, []);

  // ─── Save settings to Supabase ───
  const handleSave = async () => {
    setSaving(true);
    try {
      const { error } = await (supabase as any)
        .from("system_settings")
        .upsert(
          {
            key: SETTINGS_KEY,
            value: settings as any,
            description: "إعدادات لوحة التحكم",
            updated_at: new Date().toISOString(),
          },
          { onConflict: "key" }
        );

      if (error) throw error;

      toast({ title: "✅ تم الحفظ", description: "تم حفظ الإعدادات بنجاح" });
      setSavedRecently(true);
      setTimeout(() => setSavedRecently(false), 3000);
    } catch (err: any) {
      toast({ title: "خطأ", description: err.message || "فشل حفظ الإعدادات", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  // ─── Helpers ───
  const updateNotif = (key: keyof DashboardSettings["notifications"], value: any) =>
    setSettings((prev) => ({ ...prev, notifications: { ...prev.notifications, [key]: value } }));

  const updateSystem = (key: keyof DashboardSettings["system"], value: any) =>
    setSettings((prev) => ({ ...prev, system: { ...prev.system, [key]: value } }));

  const updateAppearance = (key: keyof DashboardSettings["appearance"], value: any) =>
    setSettings((prev) => ({ ...prev, appearance: { ...prev.appearance, [key]: value } }));

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Tabs defaultValue="notifications" className="w-full">
        <TabsList className="mb-6 w-full justify-start">
          <TabsTrigger value="notifications" className="gap-2">
            <Bell className="h-4 w-4" />
            الإشعارات
          </TabsTrigger>
          <TabsTrigger value="system" className="gap-2">
            <Database className="h-4 w-4" />
            النظام
          </TabsTrigger>
          <TabsTrigger value="appearance" className="gap-2">
            <Palette className="h-4 w-4" />
            المظهر
          </TabsTrigger>
          <TabsTrigger value="security" className="gap-2">
            <Shield className="h-4 w-4" />
            الأمان
          </TabsTrigger>
          <TabsTrigger value="periods" className="gap-2">
            <ArchiveX className="h-4 w-4" />
            إغلاق الدورة
          </TabsTrigger>
        </TabsList>

        {/* ─── Notifications ─── */}
        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                إعدادات الإشعارات
              </CardTitle>
              <CardDescription>تحكم في كيفية تلقي الإشعارات والتنبيهات</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {[
                { key: "urgentAlerts" as const, label: "التنبيهات العاجلة", desc: "تلقي إشعارات فورية للحالات الحرجة" },
                { key: "newMessages" as const, label: "الرسائل الجديدة", desc: "إشعار عند وصول رسائل جديدة" },
                { key: "dailyReport" as const, label: "التقرير اليومي", desc: "تلقي ملخص يومي عبر البريد الإلكتروني" },
                { key: "weeklyReport" as const, label: "التقرير الأسبوعي", desc: "تلقي تقرير أسبوعي شامل" },
                { key: "soundEnabled" as const, label: "الأصوات", desc: "تشغيل صوت عند وصول إشعار" },
                { key: "emailNotifications" as const, label: "إشعارات البريد الإلكتروني", desc: "تلقي نسخة من الإشعارات عبر البريد" },
              ].map((item, i, arr) => (
                <div key={item.key}>
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>{item.label}</Label>
                      <p className="text-sm text-muted-foreground">{item.desc}</p>
                    </div>
                    <Switch
                      checked={settings.notifications[item.key] as boolean}
                      onCheckedChange={(v) => updateNotif(item.key, v)}
                    />
                  </div>
                  {i < arr.length - 1 && <Separator className="mt-6" />}
                </div>
              ))}

              <Separator />
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  البريد الإلكتروني للتقارير
                </Label>
                <Input
                  type="email"
                 
                  value={settings.notifications.reportEmail}
                  onChange={(e) => updateNotif("reportEmail", e.target.value)}
                  placeholder="admin@pib.ps"
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ─── System ─── */}
        <TabsContent value="system" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                إعدادات النظام
              </CardTitle>
              <CardDescription>تخصيص إعدادات النظام والتحليلات</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Globe className="h-4 w-4" />
                    اللغة
                  </Label>
                  <Select
                    value={settings.system.language}
                    onValueChange={(v) => updateSystem("language", v)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ar">العربية</SelectItem>
                      <SelectItem value="en">English</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    حد وقت الاستجابة (دقائق)
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    تنبيه عند تجاوز وقت الاستجابة:{" "}
                    <span className="font-bold text-foreground">
                      {settings.system.responseTimeThreshold}
                    </span>{" "}
                    دقائق
                  </p>
                  <Slider
                    value={[settings.system.responseTimeThreshold]}
                    min={1}
                    max={15}
                    step={1}
                    onValueChange={([v]) => updateSystem("responseTimeThreshold", v)}
                  />
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4" />
                    حد المشاعر السلبية (%)
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    تنبيه عند تجاوز نسبة السلبية:{" "}
                    <span className="font-bold text-foreground">
                      {settings.system.negativeSentimentThreshold}%
                    </span>
                  </p>
                  <Slider
                    value={[settings.system.negativeSentimentThreshold]}
                    min={10}
                    max={50}
                    step={5}
                    onValueChange={([v]) => updateSystem("negativeSentimentThreshold", v)}
                  />
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>التوزيع التلقائي للمحادثات</Label>
                    <p className="text-sm text-muted-foreground">
                      توزيع المحادثات الجديدة تلقائياً على الموظفين
                    </p>
                  </div>
                  <Switch
                    checked={settings.system.autoAssignConversations}
                    onCheckedChange={(v) => updateSystem("autoAssignConversations", v)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>تقييم الذكاء الاصطناعي</Label>
                    <p className="text-sm text-muted-foreground">
                      تفعيل تقييم المحادثات بالذكاء الاصطناعي (Gemini)
                    </p>
                  </div>
                  <Switch
                    checked={settings.system.aiEvaluationEnabled}
                    onCheckedChange={(v) => updateSystem("aiEvaluationEnabled", v)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ─── Appearance ─── */}
        <TabsContent value="appearance" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="h-5 w-5" />
                إعدادات المظهر
              </CardTitle>
              <CardDescription>تخصيص مظهر الواجهة</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="flex items-center gap-2">
                    <Moon className="h-4 w-4" />
                    الوضع الداكن
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    استخدم زر تبديل الوضع في شريط الأدوات العلوي
                  </p>
                </div>
              </div>
              <Separator />
              <div className="space-y-2">
                <Label>حجم الخط</Label>
                <Select
                  value={settings.appearance.fontSize}
                  onValueChange={(v) => updateAppearance("fontSize", v)}
                >
                  <SelectTrigger className="w-[200px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="small">صغير</SelectItem>
                    <SelectItem value="medium">متوسط</SelectItem>
                    <SelectItem value="large">كبير</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Separator />
              <div className="space-y-2">
                <Label>كثافة العرض</Label>
                <Select
                  value={settings.appearance.density}
                  onValueChange={(v) => updateAppearance("density", v)}
                >
                  <SelectTrigger className="w-[200px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="compact">مضغوط</SelectItem>
                    <SelectItem value="comfortable">مريح</SelectItem>
                    <SelectItem value="spacious">واسع</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ─── Security ─── */}
        <TabsContent value="security" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                إعدادات الأمان
              </CardTitle>
              <CardDescription>إدارة إعدادات الأمان والخصوصية</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>تغيير كلمة المرور</Label>
                <div className="grid gap-4 md:grid-cols-2">
                  <Input type="password" placeholder="كلمة المرور الحالية" />
                  <Input type="password" placeholder="كلمة المرور الجديدة" />
                </div>
                <Button variant="outline" size="sm" className="mt-2">
                  تحديث كلمة المرور
                </Button>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>المصادقة الثنائية</Label>
                  <p className="text-sm text-muted-foreground">إضافة طبقة أمان إضافية لحسابك</p>
                </div>
                <Button variant="outline">تفعيل</Button>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>سجل النشاط</Label>
                  <p className="text-sm text-muted-foreground">عرض سجل تسجيل الدخول والنشاطات</p>
                </div>
                <Button variant="outline">عرض السجل</Button>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>الجلسات النشطة</Label>
                  <p className="text-sm text-muted-foreground">إدارة الأجهزة المتصلة بحسابك</p>
                </div>
                <Button variant="outline">إدارة الجلسات</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

        {/* ─── Periods ─── */}
        <TabsContent value="periods" className="space-y-6">
          {/* إغلاق الدورة */}
          <Card className="border-destructive/30">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-destructive">
                <ArchiveX className="h-5 w-5" />
                إغلاق دورة تقييم
              </CardTitle>
              <CardDescription>
                يحفظ إحصائيات الدورة الحالية في سجل دائم ثم يؤرشف جميع المحادثات للبدء من جديد
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 p-4 flex gap-3">
                <AlertTriangle className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-amber-700 dark:text-amber-400">
                  <p className="font-bold mb-1">تنبيه:</p>
                  <p>ستُؤرشف جميع المحادثات النشطة (لن تُحذف). الإحصائيات ستُحفظ في السجل التاريخي.</p>
                </div>
              </div>
              <div className="space-y-2">
                <Label>اسم الدورة (مثال: مايو 2026)</Label>
                <div className="flex gap-3">
                  <Input
                    placeholder="مثال: الربع الثاني 2026"
                    value={periodLabel}
                    onChange={e => setPeriodLabel(e.target.value)}
                    className="flex-1"
                  />
                  <Button
                    variant="destructive"
                    onClick={handleClosePeriod}
                    disabled={closingPeriod || !periodLabel.trim()}
                    className="gap-2 min-w-[140px]"
                  >
                    {closingPeriod ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArchiveX className="h-4 w-4" />}
                    {closingPeriod ? "جاري الإغلاق..." : "إغلاق الدورة"}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* السجل التاريخي */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-5 w-5" />
                السجل التاريخي للدورات
              </CardTitle>
              <CardDescription>إحصائيات الدورات السابقة المحفوظة</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingSnapshots ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : snapshots.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">لا توجد دورات مغلقة بعد</p>
              ) : (
                <div className="space-y-3">
                  {snapshots.map(s => (
                    <div key={s.id} className="rounded-xl border border-border bg-muted/30 p-4">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-bold text-base">{s.period_label}</h4>
                        <span className="text-xs text-muted-foreground">
                          {new Date(s.created_at).toLocaleDateString('ar-EG')}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 md:grid-cols-6 gap-3 text-center">
                        {[
                          { label: "محادثات", value: s.total_conversations, cls: "text-foreground" },
                          { label: "رسائل", value: s.total_messages, cls: "text-foreground" },
                          { label: "إيجابي", value: s.positive_count, cls: "text-emerald-500" },
                          { label: "محايد", value: s.neutral_count, cls: "text-amber-500" },
                          { label: "سلبي", value: s.negative_count, cls: "text-red-500" },
                          { label: "رضا", value: `${s.avg_satisfaction}%`, cls: "text-primary" },
                        ].map(item => (
                          <div key={item.label} className="rounded-lg bg-background border border-border/50 p-2">
                            <div className={`text-lg font-black ${item.cls}`}>{item.value}</div>
                            <div className="text-[10px] text-muted-foreground font-medium">{item.label}</div>
                          </div>
                        ))}
                      </div>
                      {s.top_category && (
                        <p className="text-xs text-muted-foreground mt-2">
                          أكثر فئة: <span className="font-bold text-foreground">{s.top_category}</span>
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

      {/* ─── Save Button ─── */}
      <div className="flex items-center justify-end gap-3">
        {savedRecently && (
          <div className="flex items-center gap-2 text-positive text-sm font-medium animate-fade-in">
            <CheckCircle className="h-4 w-4" />
            تم الحفظ بنجاح
          </div>
        )}
        <Button onClick={handleSave} className="gap-2 min-w-[140px]" disabled={saving}>
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : savedRecently ? (
            <CheckCircle className="h-4 w-4" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {saving ? "جاري الحفظ..." : "حفظ الإعدادات"}
        </Button>
      </div>
    </div>
  );
}
