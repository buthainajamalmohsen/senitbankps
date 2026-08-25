import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { User, Mail, Building, Shield, Calendar, Edit, Save, X, Loader2, ArrowRight } from "lucide-react";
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
import { AvatarUpload } from "@/components/profile/AvatarUpload";
import { PerformanceStats } from "@/components/profile/PerformanceStats";
import { EmployeeReviewHistory } from "@/components/dashboard/EmployeeReviewHistory";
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

const Profile = () => {
  const { t } = useTranslation();
  const { user, profile, role, loading } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [editedData, setEditedData] = useState<EditedData>({
    full_name: "",
    email: "",
    department: "",
  });

  // Update avatar URL when profile loads
  useEffect(() => {
    if (profile?.avatar_url) {
      setAvatarUrl(profile.avatar_url);
    }
  }, [profile]);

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
      toast.error(t("myProfile.nameRequired"));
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

      toast.success(t("myProfile.saveSuccess"));
      setIsEditing(false);

      // Reload page to refresh profile data
      window.location.reload();
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error(t("myProfile.saveError"));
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
    if (!dateString) return t("myProfile.unavailable");
    try {
      return new Date(dateString).toLocaleDateString(t("team.dateLocale"), {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    } catch {
      return t("myProfile.unavailable");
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
        <p className="text-muted-foreground">{t("myProfile.signInPrompt")}</p>
        <Link to="/auth">
          <Button>{t("common.login")}</Button>
        </Link>
      </div>
    );
  }

  const knownRoles = ["admin", "manager", "employee"];
  const permissions = role && knownRoles.includes(role)
    ? (t(`myProfile.permissions.${role}`, { returnObjects: true }) as string[])
    : [];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-border bg-background/95 px-6 backdrop-blur">
        <div className="flex items-center gap-3">
          <Link to="/admin" className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground">
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
            {t("myProfile.backToDashboard")}
          </Link>
        </div>
        <ThemeToggle />
      </header>

      <main className="container mx-auto max-w-4xl p-6">
        {/* Profile Header */}
        <Card className="mb-6 overflow-hidden">
          <div className="hero-banner h-24 w-full" aria-hidden="true" />
          <CardContent className="pt-0">
            <div className="-mt-12 flex flex-col items-center gap-4 md:flex-row md:items-end md:gap-6">
              <AvatarUpload
                userId={user.id}
                currentAvatarUrl={avatarUrl}
                fullName={profile.full_name}
                onUploadComplete={setAvatarUrl}
              />
              <div className="flex-1 text-center md:text-right">
                <h1 className="text-2xl font-bold">{profile.full_name}</h1>
                <p className="text-muted-foreground">{profile.department || t("myProfile.customerService")}</p>
                <div className="mt-2 flex flex-wrap justify-center gap-2 md:justify-start">
                  {role && knownRoles.includes(role) && <Badge variant="default">{t(`roles.${role}`)}</Badge>}
                  <Badge variant="secondary">{profile.department || t("myProfile.customerService")}</Badge>
                </div>
              </div>
              <Button variant="outline" className="gap-2" onClick={() => setIsEditing(true)}>
                <Edit className="h-4 w-4" />
                {t("myProfile.editProfile")}
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6">
          {/* Performance Summary - Moved below header */}
          <PerformanceStats userId={user.id} />

          {/* المراجعات الرسمية الخاصة بالمستخدم — قراءة فقط، التعديل صلاحية مدير */}
          <EmployeeReviewHistory employeeId={user.id} readOnly />

          <div className="grid gap-6 md:grid-cols-2">
            {/* Personal Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  {t("myProfile.personalInfo")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">{t("myProfile.email")}</p>
                    <p className="font-medium">{profile.email}</p>
                  </div>
                </div>
                <Separator />
                <div className="flex items-center gap-3">
                  <Building className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">{t("myProfile.department")}</p>
                    <p className="font-medium">{profile.department || t("myProfile.unspecified")}</p>
                  </div>
                </div>
                <Separator />
                <div className="flex items-center gap-3">
                  <Calendar className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">{t("myProfile.joinDate")}</p>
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
                  {t("myProfile.permissionsAndAccess")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-lg bg-muted/50 p-4">
                  <p className="mb-2 font-medium">{t("myProfile.permissionsOf", { role: role ? t(`roles.${role}`) : t("roles.user") })}</p>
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
                  <p className="mb-2 font-medium">{t("myProfile.lastSignIn")}</p>
                  <p className="text-sm text-muted-foreground">
                    {user.last_sign_in_at
                      ? formatDate(user.last_sign_in_at)
                      : t("myProfile.firstSignIn")}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      {/* Edit Profile Dialog */}
      <Dialog open={isEditing} onOpenChange={setIsEditing}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{t("myProfile.edit.title")}</DialogTitle>
            <DialogDescription>
              {t("myProfile.edit.subtitle")}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">{t("myProfile.edit.fullName")}</Label>
              <Input
                id="name"
                value={editedData.full_name}
                onChange={(e) => setEditedData({ ...editedData, full_name: e.target.value })}
                placeholder={t("myProfile.edit.fullNamePlaceholder")}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">{t("myProfile.edit.email")}</Label>
              <Input
                id="email"
                type="email"
                value={editedData.email}
                disabled
                className="bg-muted"
                dir="ltr"
              />
              <p className="text-xs text-muted-foreground">{t("myProfile.edit.emailLocked")}</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="department">{t("myProfile.edit.department")}</Label>
              <Input
                id="department"
                value={editedData.department}
                onChange={(e) => setEditedData({ ...editedData, department: e.target.value })}
                placeholder={t("myProfile.edit.departmentPlaceholder")}
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={handleCancel} className="gap-2" disabled={isSaving}>
              <X className="h-4 w-4" />
              {t("myProfile.edit.cancel")}
            </Button>
            <Button onClick={handleSave} className="gap-2" disabled={isSaving}>
              {isSaving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {t("myProfile.edit.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Profile;
