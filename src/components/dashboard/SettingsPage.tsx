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
                  dir="ltr"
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
