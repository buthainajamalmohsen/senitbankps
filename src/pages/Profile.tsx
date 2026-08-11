import { useState, useEffect } from "react";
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

const roleLabels: Record<string, string> = {
  admin: "General supervisor",
  manager: "Manager",
  employee: "Employee",
};

const rolePermissions: Record<string, string[]> = {
  admin: [
    "Manage all users and roles",
    "Full system access",
    "Manage general settings",
    "Review all reports and analytics",
  ],
  manager: [
    "Manage the customer service team",
    "Review and evaluate conversations",
    "Access to reports and analytics",
    "Manage smart alerts",
  ],
  employee: [
    "Handling customer conversations",
    "View your own dashboard",
    "Profile access",
  ],
};

const Profile = () => {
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
      toast.error("Please enter the full name");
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

      toast.success("Changes saved successfully");
      setIsEditing(false);

      // Reload page to refresh profile data
      window.location.reload();
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error("An error occurred while saving changes");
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
    if (!dateString) return "Unavailable";
    try {
      return new Date(dateString).toLocaleDateString("ar-PS", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    } catch {
      return "Unavailable";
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
        <p className="text-muted-foreground">Please sign in to view the profile</p>
        <Link to="/auth">
          <Button>Sign in</Button>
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
          <Link to="/admin" className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground">
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
            Back to dashboard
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
                <p className="text-muted-foreground">{profile.department || "Customer service"}</p>
                <div className="mt-2 flex flex-wrap justify-center gap-2 md:justify-start">
                  {role && <Badge variant="default">{roleLabels[role]}</Badge>}
                  <Badge variant="secondary">{profile.department || "Customer service"}</Badge>
                </div>
              </div>
              <Button variant="outline" className="gap-2" onClick={() => setIsEditing(true)}>
                <Edit className="h-4 w-4" />
                Edit profile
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
                  Personal information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Email</p>
                    <p className="font-medium">{profile.email}</p>
                  </div>
                </div>
                <Separator />
                <div className="flex items-center gap-3">
                  <Building className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Department</p>
                    <p className="font-medium">{profile.department || "Unspecified"}</p>
                  </div>
                </div>
                <Separator />
                <div className="flex items-center gap-3">
                  <Calendar className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Join date</p>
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
                  Permissions and access
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-lg bg-muted/50 p-4">
                  <p className="mb-2 font-medium">صلاحيات {role ? roleLabels[role] : "User"}</p>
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
                  <p className="mb-2 font-medium">Last sign-in</p>
                  <p className="text-sm text-muted-foreground">
                    {user.last_sign_in_at
                      ? formatDate(user.last_sign_in_at)
                      : "First sign-in"}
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
            <DialogTitle>Edit profile</DialogTitle>
            <DialogDescription>
              Update your personal information below
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full name</Label>
              <Input
                id="name"
                value={editedData.full_name}
                onChange={(e) => setEditedData({ ...editedData, full_name: e.target.value })}
                placeholder="Enter your full name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={editedData.email}
                disabled
                className="bg-muted"
                dir="ltr"
              />
              <p className="text-xs text-muted-foreground">The email address cannot be changed</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="department">Department</Label>
              <Input
                id="department"
                value={editedData.department}
                onChange={(e) => setEditedData({ ...editedData, department: e.target.value })}
                placeholder="Enter the department name"
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={handleCancel} className="gap-2" disabled={isSaving}>
              <X className="h-4 w-4" />
              Cancel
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
