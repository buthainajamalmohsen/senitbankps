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
  SlidersHorizontal,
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
import { useAuth } from "@/hooks/useAuth";
import { useTranslation } from "react-i18next";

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

// أوزان معادلة تقييم أداء الموظف — راجع server/services/employeePerformanceService.js
interface EvalWeights {
  csat: number;
  agent_rating: number;
  ai_rating: number;
  sla_compliance: number;
  resolution_rate: number;
  min_conversations: number;
}

const defaultEvalWeights: EvalWeights = {
  csat: 0.35, agent_rating: 0.25, ai_rating: 0.15, sla_compliance: 0.15, resolution_rate: 0.10, min_conversations: 5
};

const WEIGHT_FIELDS: { key: keyof Omit<EvalWeights, "min_conversations">; labelKey: string }[] = [
  { key: "csat", labelKey: "eval.reviews.breakdown.csat" },
  { key: "agent_rating", labelKey: "eval.reviews.breakdown.agentRating" },
  { key: "ai_rating", labelKey: "eval.reviews.breakdown.aiRating" },
  { key: "sla_compliance", labelKey: "eval.reviews.breakdown.slaCompliance" },
  { key: "resolution_rate", labelKey: "eval.reviews.breakdown.resolutionRate" },
];

export function SettingsPage() {
  const { toast } = useToast();
  const { t } = useTranslation();
  const { role } = useAuth();
  const [settings, setSettings] = useState<DashboardSettings>(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedRecently, setSavedRecently] = useState(false);
  const [periodLabel, setPeriodLabel] = useState("");
  const [closingPeriod, setClosingPeriod] = useState(false);
  const [snapshots, setSnapshots] = useState<any[]>([]);
  const [loadingSnapshots, setLoadingSnapshots] = useState(false);
  const [evalWeights, setEvalWeights] = useState<EvalWeights>(defaultEvalWeights);
  const [loadingWeights, setLoadingWeights] = useState(true);
  const [savingWeights, setSavingWeights] = useState(false);

  const canManageWeights = role === "manager" || role === "admin";
  const weightsSum = WEIGHT_FIELDS.reduce((s, f) => s + (evalWeights[f.key] || 0), 0);
  const weightsSumOk = Math.abs(weightsSum - 1) <= 0.02;

  const fetchEvalWeights = async () => {
    setLoadingWeights(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
      const res = await fetch(`${API_URL}/api/settings/employee-weights`, {
        headers: { Authorization: `Bearer ${session?.access_token}` }
      });
      if (res.ok) {
        const { weights } = await res.json();
        setEvalWeights({ ...defaultEvalWeights, ...weights });
      }
    } catch (e) { console.error(e); }
    finally { setLoadingWeights(false); }
  };

  useEffect(() => { if (canManageWeights) fetchEvalWeights(); }, [canManageWeights]);

  const updateWeight = (key: keyof EvalWeights, value: number) =>
    setEvalWeights((prev) => ({ ...prev, [key]: value }));

  const handleSaveWeights = async () => {
    if (!weightsSumOk) return;
    setSavingWeights(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
      const res = await fetch(`${API_URL}/api/settings/employee-weights`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token}` },
        body: JSON.stringify(evalWeights),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast({ title: t("settings.toastSaved"), description: t("settings.toastSavedDesc") });
    } catch (e: any) {
      toast({ title: t("settings.toastError"), description: e.message || t("settings.toastSaveFailed"), variant: "destructive" });
    } finally {
      setSavingWeights(false);
    }
  };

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
      toast({ title: t("settings.toastError"), description: t("settings.periods.enterNameFirst"), variant: "destructive" });
      return;
    }
    if (!confirm(t("settings.periods.confirmClose", { label: periodLabel }))) return;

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
      toast({ title: t("settings.periods.closed"), description: t("settings.periods.closedDesc", { count: data.archived }) });
      setPeriodLabel("");
      fetchSnapshots();
    } catch (e: any) {
      toast({ title: t("settings.toastError"), description: e.message, variant: "destructive" });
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
            description: "Dashboard settings",
            updated_at: new Date().toISOString(),
          },
          { onConflict: "key" }
        );

      if (error) throw error;

      toast({ title: t("settings.toastSaved"), description: t("settings.toastSavedDesc") });
      setSavedRecently(true);
      setTimeout(() => setSavedRecently(false), 3000);
    } catch (err: any) {
      toast({ title: t("settings.toastError"), description: err.message || t("settings.toastSaveFailed"), variant: "destructive" });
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
            {t("settings.tabs.notifications")}
          </TabsTrigger>
          <TabsTrigger value="system" className="gap-2">
            <Database className="h-4 w-4" />
            {t("settings.tabs.system")}
          </TabsTrigger>
          <TabsTrigger value="appearance" className="gap-2">
            <Palette className="h-4 w-4" />
            {t("settings.tabs.appearance")}
          </TabsTrigger>
          <TabsTrigger value="security" className="gap-2">
            <Shield className="h-4 w-4" />
            {t("settings.tabs.security")}
          </TabsTrigger>
          <TabsTrigger value="periods" className="gap-2">
            <ArchiveX className="h-4 w-4" />
            {t("settings.tabs.periods")}
          </TabsTrigger>
          {canManageWeights && (
            <TabsTrigger value="evalWeights" className="gap-2">
              <SlidersHorizontal className="h-4 w-4" />
              {t("settings.tabs.evalWeights")}
            </TabsTrigger>
          )}
        </TabsList>

        {/* ─── Notifications ─── */}
        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                {t("settings.notifications.title")}
              </CardTitle>
              <CardDescription>{t("settings.notifications.desc")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {[
                { key: "urgentAlerts" as const, label: t("settings.notifications.urgentAlerts"), desc: t("settings.notifications.urgentAlertsDesc") },
                { key: "newMessages" as const, label: t("settings.notifications.newMessages"), desc: t("settings.notifications.newMessagesDesc") },
                { key: "dailyReport" as const, label: t("settings.notifications.dailyReport"), desc: t("settings.notifications.dailyReportDesc") },
                { key: "weeklyReport" as const, label: t("settings.notifications.weeklyReport"), desc: t("settings.notifications.weeklyReportDesc") },
                { key: "soundEnabled" as const, label: t("settings.notifications.sound"), desc: t("settings.notifications.soundDesc") },
                { key: "emailNotifications" as const, label: t("settings.notifications.email"), desc: t("settings.notifications.emailDesc") },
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
                  {t("settings.notifications.reportsEmail")}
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
                {t("settings.system.title")}
              </CardTitle>
              <CardDescription>{t("settings.system.desc")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Globe className="h-4 w-4" />
                    {t("settings.system.language")}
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
                    {t("settings.system.responseTime")}
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    {t("settings.system.responseTimeDesc", { n: settings.system.responseTimeThreshold })}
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
                    {t("settings.system.negativeSentiment")}
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    {t("settings.system.negativeSentimentDesc", { n: settings.system.negativeSentimentThreshold })}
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
                    <Label>{t("settings.system.autoAssign")}</Label>
                    <p className="text-sm text-muted-foreground">
                      {t("settings.system.autoAssignDesc")}
                    </p>
                  </div>
                  <Switch
                    checked={settings.system.autoAssignConversations}
                    onCheckedChange={(v) => updateSystem("autoAssignConversations", v)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>{t("settings.system.aiEvaluation")}</Label>
                    <p className="text-sm text-muted-foreground">
                      {t("settings.system.aiEvaluationDesc")}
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
                {t("settings.appearance.title")}
              </CardTitle>
              <CardDescription>{t("settings.appearance.desc")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="flex items-center gap-2">
                    <Moon className="h-4 w-4" />
                    {t("settings.appearance.darkMode")}
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    {t("settings.appearance.darkModeDesc")}
                  </p>
                </div>
              </div>
              <Separator />
              <div className="space-y-2">
                <Label>{t("settings.appearance.fontSize")}</Label>
                <Select
                  value={settings.appearance.fontSize}
                  onValueChange={(v) => updateAppearance("fontSize", v)}
                >
                  <SelectTrigger className="w-[200px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="small">{t("settings.appearance.small")}</SelectItem>
                    <SelectItem value="medium">{t("settings.appearance.medium")}</SelectItem>
                    <SelectItem value="large">{t("settings.appearance.large")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Separator />
              <div className="space-y-2">
                <Label>{t("settings.appearance.density")}</Label>
                <Select
                  value={settings.appearance.density}
                  onValueChange={(v) => updateAppearance("density", v)}
                >
                  <SelectTrigger className="w-[200px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="compact">{t("settings.appearance.compact")}</SelectItem>
                    <SelectItem value="comfortable">{t("settings.appearance.comfortable")}</SelectItem>
                    <SelectItem value="spacious">{t("settings.appearance.spacious")}</SelectItem>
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
                {t("settings.security.title")}
              </CardTitle>
              <CardDescription>{t("settings.security.desc")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>{t("settings.security.changePassword")}</Label>
                <div className="grid gap-4 md:grid-cols-2">
                  <Input type="password" placeholder={t("settings.security.currentPassword")} />
                  <Input type="password" placeholder={t("settings.security.newPassword")} />
                </div>
                <Button variant="outline" size="sm" className="mt-2">
                  {t("settings.security.updatePassword")}
                </Button>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>{t("settings.security.twoFactor")}</Label>
                  <p className="text-sm text-muted-foreground">{t("settings.security.twoFactorDesc")}</p>
                </div>
                <Button variant="outline">{t("settings.security.enable")}</Button>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>{t("settings.security.activityLog")}</Label>
                  <p className="text-sm text-muted-foreground">{t("settings.security.activityLogDesc")}</p>
                </div>
                <Button variant="outline">{t("settings.security.viewLog")}</Button>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>{t("settings.security.activeSessions")}</Label>
                  <p className="text-sm text-muted-foreground">{t("settings.security.activeSessionsDesc")}</p>
                </div>
                <Button variant="outline">{t("settings.security.manageSessions")}</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ─── Periods ─── */}
        <TabsContent value="periods" className="space-y-6">
          {/* إغلاق الدورة */}
          <Card className="border-destructive/30">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-destructive">
                <ArchiveX className="h-5 w-5" />
                {t("settings.periods.closeTitle")}
              </CardTitle>
              <CardDescription>
                {t("settings.periods.closeDesc")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 p-4 flex gap-3">
                <AlertTriangle className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-amber-700 dark:text-amber-400">
                  <p className="font-bold mb-1">{t("settings.periods.alertLabel")}</p>
                  <p>{t("settings.periods.alertText")}</p>
                </div>
              </div>
              <div className="space-y-2">
                <Label>{t("settings.periods.periodNameLabel")}</Label>
                <div className="flex gap-3">
                  <Input
                    placeholder={t("settings.periods.periodNamePlaceholder")}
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
                    {closingPeriod ? t("settings.periods.closing") : t("settings.periods.closeButton")}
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
                {t("settings.periods.historyTitle")}
              </CardTitle>
              <CardDescription>{t("settings.periods.historyDesc")}</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingSnapshots ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : snapshots.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">{t("settings.periods.noSnapshots")}</p>
              ) : (
                <div className="space-y-3">
                  {snapshots.map(s => (
                    <div key={s.id} className="rounded-xl border border-border bg-muted/30 p-4">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-bold text-base">{s.period_label}</h4>
                        <span className="text-xs text-muted-foreground">
                          {new Date(s.created_at).toLocaleDateString('en-US')}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 md:grid-cols-6 gap-3 text-center">
                        {[
                          { label: t("settings.periods.statConversations"), value: s.total_conversations, cls: "text-foreground" },
                          { label: t("settings.periods.statMessages"), value: s.total_messages, cls: "text-foreground" },
                          { label: t("settings.periods.statPositive"), value: s.positive_count, cls: "text-emerald-500" },
                          { label: t("settings.periods.statNeutral"), value: s.neutral_count, cls: "text-amber-500" },
                          { label: t("settings.periods.statNegative"), value: s.negative_count, cls: "text-red-500" },
                          { label: t("settings.periods.statSatisfaction"), value: `${s.avg_satisfaction}%`, cls: "text-primary" },
                        ].map(item => (
                          <div key={item.label} className="rounded-lg bg-background border border-border/50 p-2">
                            <div className={`text-lg font-black ${item.cls}`}>{item.value}</div>
                            <div className="text-[10px] text-muted-foreground font-medium">{item.label}</div>
                          </div>
                        ))}
                      </div>
                      {s.top_category && (
                        <p className="text-xs text-muted-foreground mt-2">
                          {t("settings.periods.topCategory")} <span className="font-bold text-foreground">{s.top_category}</span>
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ─── أوزان تقييم أداء الموظف ─── */}
        {canManageWeights && (
          <TabsContent value="evalWeights" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <SlidersHorizontal className="h-5 w-5" />
                  {t("settings.evalWeights.title")}
                </CardTitle>
                <CardDescription>{t("settings.evalWeights.desc")}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {loadingWeights ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  </div>
                ) : (
                  <>
                    {WEIGHT_FIELDS.map(({ key, labelKey }) => (
                      <div key={key} className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <Label>{t(labelKey)}</Label>
                          <span className="font-bold">{Math.round(evalWeights[key] * 100)}%</span>
                        </div>
                        <Slider
                          value={[Math.round(evalWeights[key] * 100)]}
                          onValueChange={([v]) => updateWeight(key, v / 100)}
                          max={100}
                          step={1}
                        />
                      </div>
                    ))}

                    <p className={weightsSumOk ? "text-sm font-bold text-positive" : "text-sm font-bold text-destructive"}>
                      {t("settings.evalWeights.sum", { value: Math.round(weightsSum * 100) })}
                    </p>

                    <Separator />

                    <div className="space-y-2">
                      <Label>{t("settings.evalWeights.minConversations")}</Label>
                      <Input
                        type="number"
                        min={1}
                        value={evalWeights.min_conversations}
                        onChange={(e) => updateWeight("min_conversations", Math.max(1, parseInt(e.target.value, 10) || 1))}
                        className="max-w-[160px]"
                      />
                      <p className="text-xs text-muted-foreground">{t("settings.evalWeights.minConversationsDesc")}</p>
                    </div>

                    <Button onClick={handleSaveWeights} disabled={!weightsSumOk || savingWeights} className="gap-2">
                      {savingWeights ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                      {t("settings.save")}
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      {/* ─── Save Button ─── */}
      <div className="flex items-center justify-end gap-3">
        {savedRecently && (
          <div className="flex items-center gap-2 text-positive text-sm font-medium animate-fade-in">
            <CheckCircle className="h-4 w-4" />
            {t("settings.savedSuccess")}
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
          {saving ? t("settings.saving") : t("settings.save")}
        </Button>
      </div>
    </div>
  );
}
