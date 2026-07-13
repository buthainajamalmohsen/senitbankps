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
      toast({ title: "Error", description: "Enter the period name first", variant: "destructive" });
      return;
    }
    if (!confirm(`Are you sure you want to close the period "${periodLabel}"?\nStatistics will be saved and all conversations archived.`)) return;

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
      toast({ title: "Period closed", description: `Archived ${data.archived} conversations and saved statistics` });
      setPeriodLabel("");
      fetchSnapshots();
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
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

      toast({ title: "Saved", description: "Settings saved successfully" });
      setSavedRecently(true);
      setTimeout(() => setSavedRecently(false), 3000);
    } catch (err: any) {
      toast({ title: "Error", description: err.message || "Failed to save settings", variant: "destructive" });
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
            Notifications
          </TabsTrigger>
          <TabsTrigger value="system" className="gap-2">
            <Database className="h-4 w-4" />
            System
          </TabsTrigger>
          <TabsTrigger value="appearance" className="gap-2">
            <Palette className="h-4 w-4" />
            Appearance
          </TabsTrigger>
          <TabsTrigger value="security" className="gap-2">
            <Shield className="h-4 w-4" />
            Security
          </TabsTrigger>
          <TabsTrigger value="periods" className="gap-2">
            <ArchiveX className="h-4 w-4" />
            Close the period
          </TabsTrigger>
        </TabsList>

        {/* ─── Notifications ─── */}
        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                Notification settings
              </CardTitle>
              <CardDescription>Control how you receive notifications and alerts</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {[
                { key: "urgentAlerts" as const, label: "Urgent alerts", desc: "Receive instant notifications for critical cases" },
                { key: "newMessages" as const, label: "New messages", desc: "Notify when new messages arrive" },
                { key: "dailyReport" as const, label: "Daily report", desc: "Receive a daily summary via email" },
                { key: "weeklyReport" as const, label: "Weekly report", desc: "Receive a comprehensive weekly report" },
                { key: "soundEnabled" as const, label: "Votes", desc: "Play a sound when a notification arrives" },
                { key: "emailNotifications" as const, label: "Email notifications", desc: "Receive a copy of notifications via email" },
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
                  Reports email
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
                System settings
              </CardTitle>
              <CardDescription>Customize system and analytics settings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Globe className="h-4 w-4" />
                    Language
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
                    Response time limit (minutes)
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
                    Negative sentiment limit (%)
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
                    <Label>Automatic distribution of conversations</Label>
                    <p className="text-sm text-muted-foreground">
                      Automatically distribute new conversations to staff
                    </p>
                  </div>
                  <Switch
                    checked={settings.system.autoAssignConversations}
                    onCheckedChange={(v) => updateSystem("autoAssignConversations", v)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>AI evaluation</Label>
                    <p className="text-sm text-muted-foreground">
                      Enable AI conversation evaluation (Gemini)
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
                Appearance settings
              </CardTitle>
              <CardDescription>Customize the interface appearance</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="flex items-center gap-2">
                    <Moon className="h-4 w-4" />
                    Dark mode
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Use the mode toggle in the top toolbar
                  </p>
                </div>
              </div>
              <Separator />
              <div className="space-y-2">
                <Label>Font size</Label>
                <Select
                  value={settings.appearance.fontSize}
                  onValueChange={(v) => updateAppearance("fontSize", v)}
                >
                  <SelectTrigger className="w-[200px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="small">Small</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="large">Large</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Separator />
              <div className="space-y-2">
                <Label>Display density</Label>
                <Select
                  value={settings.appearance.density}
                  onValueChange={(v) => updateAppearance("density", v)}
                >
                  <SelectTrigger className="w-[200px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="compact">Compact</SelectItem>
                    <SelectItem value="comfortable">Comfortable</SelectItem>
                    <SelectItem value="spacious">Wide</SelectItem>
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
                Security settings
              </CardTitle>
              <CardDescription>Manage security and privacy settings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Change password</Label>
                <div className="grid gap-4 md:grid-cols-2">
                  <Input type="password" placeholder="Current password" />
                  <Input type="password" placeholder="New password" />
                </div>
                <Button variant="outline" size="sm" className="mt-2">
                  Update password
                </Button>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Two-factor authentication</Label>
                  <p className="text-sm text-muted-foreground">Add an extra layer of security to your account</p>
                </div>
                <Button variant="outline">Enable</Button>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Activity log</Label>
                  <p className="text-sm text-muted-foreground">View the sign-in and activity log</p>
                </div>
                <Button variant="outline">View log</Button>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Active sessions</Label>
                  <p className="text-sm text-muted-foreground">Manage the devices connected to your account</p>
                </div>
                <Button variant="outline">Manage sessions</Button>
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
                Close an evaluation period
              </CardTitle>
              <CardDescription>
                Saves the current period's statistics into a permanent log, then archives all conversations to start fresh
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 p-4 flex gap-3">
                <AlertTriangle className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-amber-700 dark:text-amber-400">
                  <p className="font-bold mb-1">Alert:</p>
                  <p>All active conversations will be archived (not deleted). Statistics will be saved to the historical log.</p>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Period name (e.g. May 2026)</Label>
                <div className="flex gap-3">
                  <Input
                    placeholder="Example: Q2 2026"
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
                    {closingPeriod ? "Closing..." : "Close the period"}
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
                Historical log of periods
              </CardTitle>
              <CardDescription>Saved statistics from previous periods</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingSnapshots ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : snapshots.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No closed periods yet</p>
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
                          { label: "conversations", value: s.total_conversations, cls: "text-foreground" },
                          { label: "Messages", value: s.total_messages, cls: "text-foreground" },
                          { label: "Positive", value: s.positive_count, cls: "text-emerald-500" },
                          { label: "Neutral", value: s.neutral_count, cls: "text-amber-500" },
                          { label: "Negative", value: s.negative_count, cls: "text-red-500" },
                          { label: "Satisfaction", value: `${s.avg_satisfaction}%`, cls: "text-primary" },
                        ].map(item => (
                          <div key={item.label} className="rounded-lg bg-background border border-border/50 p-2">
                            <div className={`text-lg font-black ${item.cls}`}>{item.value}</div>
                            <div className="text-[10px] text-muted-foreground font-medium">{item.label}</div>
                          </div>
                        ))}
                      </div>
                      {s.top_category && (
                        <p className="text-xs text-muted-foreground mt-2">
                          Top category: <span className="font-bold text-foreground">{s.top_category}</span>
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ─── Save Button ─── */}
      <div className="flex items-center justify-end gap-3">
        {savedRecently && (
          <div className="flex items-center gap-2 text-positive text-sm font-medium animate-fade-in">
            <CheckCircle className="h-4 w-4" />
            Saved successfully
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
          {saving ? "Saving..." : "Save settings"}
        </Button>
      </div>
    </div>
  );
}
