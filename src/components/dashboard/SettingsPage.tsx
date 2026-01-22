import { useState } from "react";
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

export function SettingsPage() {
  const { toast } = useToast();
  const [notificationSettings, setNotificationSettings] = useState({
    urgentAlerts: true,
    newMessages: true,
    dailyReport: true,
    weeklyReport: false,
    soundEnabled: true,
    emailNotifications: true,
  });

  const [systemSettings, setSystemSettings] = useState({
    language: "ar",
    responseTimeThreshold: 5,
    negativeSentimentThreshold: 30,
    autoAssignConversations: true,
    aiEvaluationEnabled: true,
  });

  const handleSave = () => {
    toast({
      title: "تم الحفظ",
      description: "تم حفظ الإعدادات بنجاح",
    });
  };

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

        {/* Notifications Settings */}
        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                إعدادات الإشعارات
              </CardTitle>
              <CardDescription>
                تحكم في كيفية تلقي الإشعارات والتنبيهات
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>التنبيهات العاجلة</Label>
                  <p className="text-sm text-muted-foreground">
                    تلقي إشعارات فورية للحالات الحرجة
                  </p>
                </div>
                <Switch
                  checked={notificationSettings.urgentAlerts}
                  onCheckedChange={(checked) =>
                    setNotificationSettings((prev) => ({ ...prev, urgentAlerts: checked }))
                  }
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>الرسائل الجديدة</Label>
                  <p className="text-sm text-muted-foreground">
                    إشعار عند وصول رسائل جديدة
                  </p>
                </div>
                <Switch
                  checked={notificationSettings.newMessages}
                  onCheckedChange={(checked) =>
                    setNotificationSettings((prev) => ({ ...prev, newMessages: checked }))
                  }
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>التقرير اليومي</Label>
                  <p className="text-sm text-muted-foreground">
                    تلقي ملخص يومي عبر البريد الإلكتروني
                  </p>
                </div>
                <Switch
                  checked={notificationSettings.dailyReport}
                  onCheckedChange={(checked) =>
                    setNotificationSettings((prev) => ({ ...prev, dailyReport: checked }))
                  }
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>التقرير الأسبوعي</Label>
                  <p className="text-sm text-muted-foreground">
                    تلقي تقرير أسبوعي شامل
                  </p>
                </div>
                <Switch
                  checked={notificationSettings.weeklyReport}
                  onCheckedChange={(checked) =>
                    setNotificationSettings((prev) => ({ ...prev, weeklyReport: checked }))
                  }
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>الأصوات</Label>
                  <p className="text-sm text-muted-foreground">
                    تشغيل صوت عند وصول إشعار
                  </p>
                </div>
                <Switch
                  checked={notificationSettings.soundEnabled}
                  onCheckedChange={(checked) =>
                    setNotificationSettings((prev) => ({ ...prev, soundEnabled: checked }))
                  }
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>إشعارات البريد الإلكتروني</Label>
                  <p className="text-sm text-muted-foreground">
                    تلقي نسخة من الإشعارات عبر البريد
                  </p>
                </div>
                <Switch
                  checked={notificationSettings.emailNotifications}
                  onCheckedChange={(checked) =>
                    setNotificationSettings((prev) => ({ ...prev, emailNotifications: checked }))
                  }
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* System Settings */}
        <TabsContent value="system" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                إعدادات النظام
              </CardTitle>
              <CardDescription>
                تخصيص إعدادات النظام والتحليلات
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Globe className="h-4 w-4" />
                    اللغة
                  </Label>
                  <Select
                    value={systemSettings.language}
                    onValueChange={(value) =>
                      setSystemSettings((prev) => ({ ...prev, language: value }))
                    }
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

                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Mail className="h-4 w-4" />
                    البريد الإلكتروني للتقارير
                  </Label>
                  <Input
                    type="email"
                    placeholder="admin@pib.ps"
                    defaultValue="khaled.mansour@pib.ps"
                  />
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
                    تنبيه عند تجاوز وقت الاستجابة: {systemSettings.responseTimeThreshold} دقائق
                  </p>
                  <Slider
                    value={[systemSettings.responseTimeThreshold]}
                    min={1}
                    max={15}
                    step={1}
                    onValueChange={([value]) =>
                      setSystemSettings((prev) => ({ ...prev, responseTimeThreshold: value }))
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4" />
                    حد المشاعر السلبية (%)
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    تنبيه عند تجاوز نسبة السلبية: {systemSettings.negativeSentimentThreshold}%
                  </p>
                  <Slider
                    value={[systemSettings.negativeSentimentThreshold]}
                    min={10}
                    max={50}
                    step={5}
                    onValueChange={([value]) =>
                      setSystemSettings((prev) => ({ ...prev, negativeSentimentThreshold: value }))
                    }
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
                    checked={systemSettings.autoAssignConversations}
                    onCheckedChange={(checked) =>
                      setSystemSettings((prev) => ({ ...prev, autoAssignConversations: checked }))
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>تقييم الذكاء الاصطناعي</Label>
                    <p className="text-sm text-muted-foreground">
                      تفعيل تقييم المحادثات بالذكاء الاصطناعي
                    </p>
                  </div>
                  <Switch
                    checked={systemSettings.aiEvaluationEnabled}
                    onCheckedChange={(checked) =>
                      setSystemSettings((prev) => ({ ...prev, aiEvaluationEnabled: checked }))
                    }
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Appearance Settings */}
        <TabsContent value="appearance" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="h-5 w-5" />
                إعدادات المظهر
              </CardTitle>
              <CardDescription>
                تخصيص مظهر الواجهة
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="flex items-center gap-2">
                    <Moon className="h-4 w-4" />
                    الوضع الداكن
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    استخدم زر تبديل الوضع في شريط الأدوات
                  </p>
                </div>
              </div>
              <Separator />
              <div className="space-y-2">
                <Label>حجم الخط</Label>
                <Select defaultValue="medium">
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
                <Select defaultValue="comfortable">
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

        {/* Security Settings */}
        <TabsContent value="security" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                إعدادات الأمان
              </CardTitle>
              <CardDescription>
                إدارة إعدادات الأمان والخصوصية
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>تغيير كلمة المرور</Label>
                <div className="grid gap-4 md:grid-cols-2">
                  <Input type="password" placeholder="كلمة المرور الحالية" />
                  <Input type="password" placeholder="كلمة المرور الجديدة" />
                </div>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>المصادقة الثنائية</Label>
                  <p className="text-sm text-muted-foreground">
                    إضافة طبقة أمان إضافية لحسابك
                  </p>
                </div>
                <Button variant="outline">تفعيل</Button>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>سجل النشاط</Label>
                  <p className="text-sm text-muted-foreground">
                    عرض سجل تسجيل الدخول والنشاطات
                  </p>
                </div>
                <Button variant="outline">عرض السجل</Button>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>الجلسات النشطة</Label>
                  <p className="text-sm text-muted-foreground">
                    إدارة الأجهزة المتصلة بحسابك
                  </p>
                </div>
                <Button variant="outline">إدارة الجلسات</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button onClick={handleSave} className="gap-2">
          <Save className="h-4 w-4" />
          حفظ الإعدادات
        </Button>
      </div>
    </div>
  );
}
