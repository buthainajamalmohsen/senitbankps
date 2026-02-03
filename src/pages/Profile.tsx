import { useState, useEffect } from "react";
import { User, Mail, Phone, Building, Shield, Calendar, Edit, Save, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link } from "react-router-dom";
import { ThemeToggle } from "@/components/ThemeToggle";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface EditedData {
  full_name: string;
  email: string;
  department: string;
}

const roleLabels: Record<string, string> = {
  admin: "مشرف عام",
  manager: "مدير",
  employee: "موظف",
};

const rolePermissions: Record<string, string[]> = {
  admin: [
    "إدارة جميع المستخدمين والأدوار",
    "الوصول الكامل للنظام",
    "إدارة الإعدادات العامة",
    "مراجعة جميع التقارير والتحليلات",
  ],
  manager: [
    "إدارة فريق خدمة العملاء",
    "مراجعة وتقييم المحادثات",
    "الوصول للتقارير والتحليلات",
    "إدارة التنبيهات الذكية",
  ],
  employee: [
    "معالجة محادثات العملاء",
    "عرض لوحة التحكم الخاصة",
    "الوصول للملف الشخصي",
  ],
};

const Profile = () => {
  const { user, profile, role, loading } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editedData, setEditedData] = useState<EditedData>({
    full_name: "",
    email: "",
    department: "",
  });

  // Update edited data when profile loads
  useEffect(() => {
    if (profile) {
      setEditedData({
        full_name: profile.full_name || "",
        email: profile.email || "",
        department: profile.department || "",
      });
    }
  }, [profile]);

  const handleSave = async () => {
    if (!user) return;

    // Validate
    if (!editedData.full_name.trim()) {
      toast.error("يرجى إدخال الاسم الكامل");
      return;
    }

    setIsSaving(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: editedData.full_name.trim(),
          department: editedData.department.trim() || null,
        })
        .eq("user_id", user.id);

      if (error) throw error;

      toast.success("تم حفظ التغييرات بنجاح");
      setIsEditing(false);
      
      // Reload page to refresh profile data
      window.location.reload();
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error("حدث خطأ أثناء حفظ التغييرات");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    if (profile) {
      setEditedData({
        full_name: profile.full_name || "",
        email: profile.email || "",
        department: profile.department || "",
      });
    }
    setIsEditing(false);
  };

  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return "غير متوفر";
    try {
      return new Date(dateString).toLocaleDateString("ar-PS", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    } catch {
      return "غير متوفر";
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user || !profile) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background">
        <p className="text-muted-foreground">يرجى تسجيل الدخول لعرض الملف الشخصي</p>
        <Link to="/auth">
          <Button>تسجيل الدخول</Button>
        </Link>
      </div>
    );
  }

  const permissions = role ? rolePermissions[role] || [] : [];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-border bg-background/95 px-6 backdrop-blur">
        <div className="flex items-center gap-3">
          <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">
            ← العودة للوحة التحكم
          </Link>
        </div>
        <ThemeToggle />
      </header>

      <main className="container mx-auto max-w-4xl p-6">
        {/* Profile Header */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center gap-4 md:flex-row md:items-start md:gap-6">
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-primary text-primary-foreground">
                {profile.avatar_url ? (
                  <img 
                    src={profile.avatar_url} 
                    alt={profile.full_name}
                    className="h-24 w-24 rounded-full object-cover"
                  />
                ) : (
                  <User className="h-12 w-12" />
                )}
              </div>
              <div className="flex-1 text-center md:text-right">
                <h1 className="text-2xl font-bold">{profile.full_name}</h1>
                <p className="text-muted-foreground">{profile.department || "خدمة العملاء"}</p>
                <div className="mt-2 flex flex-wrap justify-center gap-2 md:justify-start">
                  {role && <Badge variant="default">{roleLabels[role]}</Badge>}
                  <Badge variant="secondary">{profile.department || "خدمة العملاء"}</Badge>
                </div>
              </div>
              <Button variant="outline" className="gap-2" onClick={() => setIsEditing(true)}>
                <Edit className="h-4 w-4" />
                تعديل الملف الشخصي
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Personal Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                المعلومات الشخصية
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <Mail className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm text-muted-foreground">البريد الإلكتروني</p>
                  <p className="font-medium">{profile.email}</p>
                </div>
              </div>
              <Separator />
              <div className="flex items-center gap-3">
                <Building className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm text-muted-foreground">القسم</p>
                  <p className="font-medium">{profile.department || "غير محدد"}</p>
                </div>
              </div>
              <Separator />
              <div className="flex items-center gap-3">
                <Calendar className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm text-muted-foreground">تاريخ الانضمام</p>
                  <p className="font-medium">{formatDate(user.created_at)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Permissions & Access */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                الصلاحيات والوصول
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg bg-muted/50 p-4">
                <p className="mb-2 font-medium">صلاحيات {role ? roleLabels[role] : "المستخدم"}</p>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  {permissions.map((permission, index) => (
                    <li key={index} className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-primary" />
                      {permission}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg border border-border p-4">
                <p className="mb-2 font-medium">آخر تسجيل دخول</p>
                <p className="text-sm text-muted-foreground">
                  {user.last_sign_in_at 
                    ? formatDate(user.last_sign_in_at)
                    : "أول تسجيل دخول"}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Performance Summary - Placeholder for future implementation */}
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>ملخص الأداء</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-4">
                <div className="rounded-lg bg-muted/50 p-4 text-center">
                  <p className="text-3xl font-bold text-primary">-</p>
                  <p className="text-sm text-muted-foreground">محادثة هذا الشهر</p>
                </div>
                <div className="rounded-lg bg-muted/50 p-4 text-center">
                  <p className="text-3xl font-bold text-primary">-</p>
                  <p className="text-sm text-muted-foreground">معدل الرضا</p>
                </div>
                <div className="rounded-lg bg-muted/50 p-4 text-center">
                  <p className="text-3xl font-bold text-primary">-</p>
                  <p className="text-sm text-muted-foreground">متوسط وقت الاستجابة</p>
                </div>
                <div className="rounded-lg bg-muted/50 p-4 text-center">
                  <p className="text-3xl font-bold text-primary">-</p>
                  <p className="text-sm text-muted-foreground">تقييم الأداء</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Edit Profile Dialog */}
      <Dialog open={isEditing} onOpenChange={setIsEditing}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>تعديل الملف الشخصي</DialogTitle>
            <DialogDescription>
              قم بتحديث معلوماتك الشخصية أدناه
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">الاسم الكامل</Label>
              <Input
                id="name"
                value={editedData.full_name}
                onChange={(e) => setEditedData({ ...editedData, full_name: e.target.value })}
                placeholder="أدخل اسمك الكامل"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">البريد الإلكتروني</Label>
              <Input
                id="email"
                type="email"
                value={editedData.email}
                disabled
                className="bg-muted"
                dir="ltr"
              />
              <p className="text-xs text-muted-foreground">لا يمكن تغيير البريد الإلكتروني</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="department">القسم</Label>
              <Input
                id="department"
                value={editedData.department}
                onChange={(e) => setEditedData({ ...editedData, department: e.target.value })}
                placeholder="أدخل اسم القسم"
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={handleCancel} className="gap-2" disabled={isSaving}>
              <X className="h-4 w-4" />
              إلغاء
            </Button>
            <Button onClick={handleSave} className="gap-2" disabled={isSaving}>
              {isSaving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              حفظ التغييرات
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Profile;
