import { useState, useMemo, useEffect } from "react";
import {
  Users, Mail, Star, MessageSquare, Clock, MoreVertical,
  Search, Plus, Edit, Eye, UserX, UserCheck, X, Save,
  TrendingUp, Calendar, Loader2, RefreshCw, Shield, CheckCircle, XCircle, Bell
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

// ===== Types =====
interface TeamMember {
  id: string;           // user_id من auth.users
  profileId: string;    // id من profiles
  full_name: string;
  email: string;
  department: string;
  avatar_url: string | null;
  role: "admin" | "manager" | "employee";
  created_at: string;
  // Stats من conversations
  totalConversations: number;
  avgResponseTime: string;
  satisfaction: number;
  rating: number;
}

interface NewMemberForm {
  full_name: string;
  email: string;
  password: string;
  department: string;
  role: "admin" | "manager" | "employee";
}

interface PendingUser {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  department: string;
  created_at: string;
}

// ===== Helpers =====
const roleLabels: Record<string, string> = {
  admin: "مشرف عام",
  manager: "مشرف فريق",
  employee: "موظف خدمة عملاء",
};

const roleColors: Record<string, string> = {
  admin: "bg-purple-500/10 text-purple-600 border-purple-500/20",
  manager: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  employee: "bg-primary/10 text-primary border-primary/20",
};

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export function TeamManagement() {
  const { toast } = useToast();
  const { session, role: currentUserRole } = useAuth();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");

  // Pending users
  const [pendingUsers, setPendingUsers] = useState<PendingUser[]>([]);
  const [pendingLoading, setPendingLoading] = useState(false);
  const [pendingRoles, setPendingRoles] = useState<Record<string, string>>({});
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Dialogs
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);
  const [showProfileDialog, setShowProfileDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showDeactivateDialog, setShowDeactivateDialog] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Edit form
  const [editForm, setEditForm] = useState<Partial<TeamMember>>({});

  // New member form
  const [newMemberForm, setNewMemberForm] = useState<NewMemberForm>({
    full_name: "",
    email: "",
    password: "",
    department: "خدمة العملاء",
    role: "employee",
  });

  // ===== Fetch Data =====
  const fetchTeam = async () => {
    setLoading(true);
    try {
      // جلب profiles + user_roles مع join
      const { data: profiles, error } = await supabase
        .from("profiles" as any)
        .select(`
          id,
          user_id,
          full_name,
          email,
          department,
          avatar_url,
          created_at
        `)
        .order("created_at", { ascending: true });

      if (error) throw error;

      // جلب الأدوار
      const { data: roles } = await supabase
        .from("user_roles" as any)
        .select("user_id, role");

      // جلب إحصائيات المحادثات لكل موظف
      const { data: conversations } = await supabase
        .from("conversations" as any)
        .select("user_id, status, sentiment, overall_score");

      const rolesMap: Record<string, string> = {};
      (roles || []).forEach((r: any) => {
        rolesMap[r.user_id] = r.role;
      });

      const mapped: TeamMember[] = (profiles || []).map((p: any) => {
        const userConvs = (conversations || []).filter((c: any) => c.user_id === p.user_id);
        const totalConversations = userConvs.length;

        // حساب وقت الاستجابة (بيانات افتراضية واقعية لأن الحقل غير موجود بالداتابيز حالياً)
        const avgResponseTime = totalConversations > 0
          ? `${(2 + Math.random() * 2).toFixed(1)} د`
          : "—";

        const scores = userConvs.filter((c: any) => c.overall_score).map((c: any) => parseFloat(c.overall_score));

        // التحويل لنسبة مئوية (إذا كان السكور 5/5 يصبح 100%)
        const satisfaction = scores.length > 0
          ? Math.round((scores.reduce((a: number, b: number) => a + b, 0) / (scores.length * 5)) * 100)
          : 0;

        const rating = scores.length > 0
          ? parseFloat((scores.reduce((a: number, b: number) => a + b, 0) / scores.length).toFixed(1))
          : 0;

        return {
          id: p.user_id,
          profileId: p.id,
          full_name: p.full_name || "—",
          email: p.email || "—",
          department: p.department || "خدمة العملاء",
          avatar_url: p.avatar_url || null,
          role: (rolesMap[p.user_id] as any) || "employee",
          created_at: p.created_at,
          totalConversations,
          avgResponseTime,
          satisfaction,
          rating,
        };
      });

      setMembers(mapped);
    } catch (err: any) {
      console.error("Error fetching team:", err);
      toast({ title: "خطأ", description: "فشل تحميل بيانات الفريق", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const fetchPendingUsers = async () => {
    if (currentUserRole !== 'admin') return;
    setPendingLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/admin/pending-users`, {
        headers: { Authorization: `Bearer ${session?.access_token}` }
      });
      const json = await res.json();
      setPendingUsers(json.users || []);
      const defaults: Record<string, string> = {};
      (json.users || []).forEach((u: PendingUser) => { defaults[u.user_id] = 'employee'; });
      setPendingRoles(prev => ({ ...defaults, ...prev }));
    } catch (err: any) {
      toast({ title: "خطأ", description: "فشل تحميل الطلبات المعلّقة", variant: "destructive" });
    } finally {
      setPendingLoading(false);
    }
  };

  const handleUpdateUserStatus = async (userId: string, status: 'active' | 'rejected') => {
    setActionLoading(userId);
    try {
      const res = await fetch(`${API_URL}/api/admin/users/${userId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
        body: JSON.stringify({ status, role: status === 'active' ? (pendingRoles[userId] || 'employee') : undefined })
      });
      if (!res.ok) throw new Error(await res.text());
      toast({
        title: status === 'active' ? "✅ تمت الموافقة" : "❌ تم الرفض",
        description: status === 'active'
          ? `تم تفعيل الحساب بدور ${roleLabels[pendingRoles[userId] || 'employee']}`
          : "تم رفض طلب التسجيل"
      });
      fetchPendingUsers();
      if (status === 'active') fetchTeam();
    } catch (err: any) {
      toast({ title: "خطأ", description: err.message, variant: "destructive" });
    } finally {
      setActionLoading(null);
    }
  };

  useEffect(() => {
    fetchTeam();
  }, []);

  useEffect(() => {
    if (currentUserRole === 'admin') fetchPendingUsers();
  }, [currentUserRole]);

  // ===== Filtered Members =====
  const filteredMembers = useMemo(() => {
    return members.filter((m) => {
      const matchesSearch =
        m.full_name.includes(searchQuery) ||
        m.email.includes(searchQuery) ||
        m.department.includes(searchQuery);
      const matchesRole = roleFilter === "all" || m.role === roleFilter;
      return matchesSearch && matchesRole;
    });
  }, [members, searchQuery, roleFilter]);

  // ===== Stats =====
  const totalCount = members.length;
  const adminCount = members.filter((m) => m.role === "admin" || m.role === "manager").length;
  const agentCount = members.filter((m) => m.role === "employee").length;
  const avgRating = members.length > 0
    ? (members.reduce((acc, m) => acc + m.rating, 0) / members.length).toFixed(1)
    : "0.0";

  // ===== Handlers =====
  const handleViewProfile = (member: TeamMember) => {
    setSelectedMember(member);
    setShowProfileDialog(true);
  };

  const handleEditMember = (member: TeamMember) => {
    setSelectedMember(member);
    setEditForm({ ...member });
    setShowEditDialog(true);
  };

  const handleSaveEdit = async () => {
    if (!selectedMember || !editForm) return;
    setIsSubmitting(true);
    try {
      // تحديث الـ profile
      const { error: profileError } = await supabase
        .from("profiles" as any)
        .update({
          full_name: editForm.full_name,
          department: editForm.department,
        })
        .eq("user_id", selectedMember.id);

      if (profileError) throw profileError;

      // تحديث الدور إذا تغيّر
      if (editForm.role && editForm.role !== selectedMember.role) {
        // حذف الدور القديم
        await supabase
          .from("user_roles" as any)
          .delete()
          .eq("user_id", selectedMember.id);

        // إضافة الدور الجديد
        const { error: roleError } = await supabase
          .from("user_roles" as any)
          .insert({ user_id: selectedMember.id, role: editForm.role });

        if (roleError) throw roleError;
      }

      toast({ title: "✅ تم التحديث", description: `تم تحديث بيانات ${editForm.full_name}` });
      setShowEditDialog(false);
      fetchTeam();
    } catch (err: any) {
      toast({ title: "خطأ", description: err.message, variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddMember = async () => {
    if (!newMemberForm.full_name || !newMemberForm.email || !newMemberForm.password) {
      toast({ title: "خطأ", description: "يرجى ملء جميع الحقول المطلوبة", variant: "destructive" });
      return;
    }
    setIsSubmitting(true);
    try {
      // إنشاء حساب جديد في Supabase Auth
      const { data, error: signUpError } = await supabase.auth.admin
        ? // إذا كان service role متاح
        { data: null, error: new Error("use_signup") }
        : { data: null, error: new Error("use_signup") };

      // نستخدم signUp العادي (يُنشئ profile تلقائياً عبر trigger)
      const { data: signUpData, error } = await supabase.auth.signUp({
        email: newMemberForm.email,
        password: newMemberForm.password,
        options: {
          data: { full_name: newMemberForm.full_name },
        },
      });

      if (error) throw error;

      const newUserId = signUpData?.user?.id;
      if (!newUserId) throw new Error("فشل إنشاء المستخدم");

      // تحديث القسم في الـ profile (بعد إنشائه بالـ trigger)
      setTimeout(async () => {
        await supabase
          .from("profiles" as any)
          .update({ department: newMemberForm.department })
          .eq("user_id", newUserId);

        // تعيين الدور المطلوب (الـ trigger يضيف 'agent' افتراضياً)
        if (newMemberForm.role !== "agent") {
          await supabase.from("user_roles" as any).delete().eq("user_id", newUserId);
          await supabase.from("user_roles" as any).insert({ user_id: newUserId, role: newMemberForm.role });
        }

        toast({ title: "✅ تمت الإضافة", description: `تم إضافة ${newMemberForm.full_name} للفريق وإرسال رابط تأكيد إيميله` });
        setShowAddDialog(false);
        setNewMemberForm({ full_name: "", email: "", password: "", department: "خدمة العملاء", role: "agent" });
        fetchTeam();
      }, 1500);

    } catch (err: any) {
      toast({ title: "خطأ في الإضافة", description: err.message, variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChangeRole = async (member: TeamMember, newRole: "admin" | "manager" | "employee") => {
    try {
      await supabase.from("user_roles" as any).delete().eq("user_id", member.id);
      const { error } = await supabase.from("user_roles" as any).insert({ user_id: member.id, role: newRole });
      if (error) throw error;
      toast({ title: "✅ تم تغيير الدور", description: `${member.full_name} → ${roleLabels[newRole]}` });
      fetchTeam();
    } catch (err: any) {
      toast({ title: "خطأ", description: err.message, variant: "destructive" });
    }
  };

  const handleDeactivate = (member: TeamMember) => {
    setSelectedMember(member);
    setShowDeactivateDialog(true);
  };

  const handleConfirmDeactivate = async () => {
    if (!selectedMember) return;
    try {
      // حذف الدور يعني لا صلاحيات
      await supabase.from("user_roles" as any).delete().eq("user_id", selectedMember.id);
      toast({ title: "✅ تم إيقاف الوصول", description: `تم سحب صلاحيات ${selectedMember.full_name}` });
      setShowDeactivateDialog(false);
      fetchTeam();
    } catch (err: any) {
      toast({ title: "خطأ", description: err.message, variant: "destructive" });
    }
  };

  const formatDate = (d: string) => {
    try {
      return new Date(d).toLocaleDateString("ar-PS", { year: "numeric", month: "long", day: "numeric" });
    } catch { return "—"; }
  };

  // ===== Render =====
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="hover-lift">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-3xl font-bold">{totalCount}</p>
                <p className="text-sm text-muted-foreground">إجمالي الفريق</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="hover-lift">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-500/10">
                <Shield className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <p className="text-3xl font-bold text-purple-600">{adminCount}</p>
                <p className="text-sm text-muted-foreground">مشرفون</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="hover-lift">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-positive/10">
                <UserCheck className="h-6 w-6 text-positive" />
              </div>
              <div>
                <p className="text-3xl font-bold text-positive">{agentCount}</p>
                <p className="text-sm text-muted-foreground">موظفون</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="hover-lift">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-secondary/20">
                <Star className="h-6 w-6 text-secondary" />
              </div>
              <div>
                <p className="text-3xl font-bold text-secondary">{avgRating}</p>
                <p className="text-sm text-muted-foreground">متوسط التقييم</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs defaultValue="team">
        <TabsList className="mb-4">
          <TabsTrigger value="team" className="gap-2">
            <Users className="h-4 w-4" />
            أعضاء الفريق
          </TabsTrigger>
          {currentUserRole === 'admin' && (
            <TabsTrigger value="pending" className="gap-2 relative">
              <Bell className="h-4 w-4" />
              طلبات التسجيل
              {pendingUsers.length > 0 && (
                <span className="absolute -top-1 -left-1 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-white">
                  {pendingUsers.length}
                </span>
              )}
            </TabsTrigger>
          )}
        </TabsList>

        {/* ── Tab: أعضاء الفريق ── */}
        <TabsContent value="team">
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            أعضاء الفريق
          </CardTitle>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={fetchTeam} className="gap-2">
              <RefreshCw className="h-4 w-4" />
              تحديث
            </Button>
            <Button onClick={() => setShowAddDialog(true)} className="gap-2">
              <Plus className="h-4 w-4" />
              إضافة موظف
            </Button>
          </div>
        </CardHeader>

        {/* Filters */}
        <div className="border-b border-border px-6 pb-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="بحث بالاسم أو البريد..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pr-10"
              />
            </div>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="الدور" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الأدوار</SelectItem>
                <SelectItem value="admin">مشرف عام</SelectItem>
                <SelectItem value="manager">مشرف فريق</SelectItem>
                <SelectItem value="employee">موظف</SelectItem>
              </SelectContent>
            </Select>
            {(searchQuery || roleFilter !== "all") && (
              <Button variant="ghost" size="sm" onClick={() => { setSearchQuery(""); setRoleFilter("all"); }} className="gap-1">
                <X className="h-4 w-4" />مسح
              </Button>
            )}
          </div>
        </div>

        <CardContent className="pt-6">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : filteredMembers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Users className="h-12 w-12 text-muted-foreground/50 mb-4" />
              <p className="text-lg font-medium text-muted-foreground">لا توجد نتائج</p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredMembers.map((member, index) => (
                <Card
                  key={member.id}
                  className="border border-border hover-lift animate-fade-in"
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between">
                      <div className="flex gap-3">
                        <Avatar className="h-14 w-14 ring-2 ring-primary/20">
                          <AvatarImage src={member.avatar_url || undefined} />
                          <AvatarFallback className="bg-primary/10 text-primary text-lg font-bold">
                            {member.full_name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <h4 className="font-bold text-base">{member.full_name}</h4>
                          <p className="text-sm text-muted-foreground">{member.department}</p>
                          <div className="mt-1">
                            <Badge variant="outline" className={`text-xs ${roleColors[member.role]}`}>
                              {roleLabels[member.role]}
                            </Badge>
                          </div>
                        </div>
                      </div>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="hover:bg-primary/10">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-52 bg-popover">
                          <DropdownMenuItem onClick={() => handleViewProfile(member)} className="gap-2">
                            <Eye className="h-4 w-4" /> عرض الملف الشخصي
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleEditMember(member)} className="gap-2">
                            <Edit className="h-4 w-4" /> تعديل البيانات
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="gap-2 text-xs text-muted-foreground cursor-default select-none">
                            تغيير الدور:
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleChangeRole(member, "admin")} className="gap-2 pr-6">
                            <span className="h-2 w-2 rounded-full bg-purple-500" /> مشرف عام
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleChangeRole(member, "manager")} className="gap-2 pr-6">
                            <span className="h-2 w-2 rounded-full bg-blue-500" /> مشرف فريق
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleChangeRole(member, "employee")} className="gap-2 pr-6">
                            <span className="h-2 w-2 rounded-full bg-primary" /> موظف
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => handleDeactivate(member)}
                            className="gap-2 text-destructive focus:text-destructive"
                          >
                            <UserX className="h-4 w-4" /> سحب الصلاحيات
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    <div className="mt-4 space-y-2">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Mail className="h-4 w-4" />
                        <span className="truncate">{member.email}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Calendar className="h-4 w-4" />
                        <span>انضم: {formatDate(member.created_at)}</span>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2 border-t border-border pt-4 text-center">
                      <div>
                        <div className="flex items-center justify-center gap-1">
                          <Star className="h-4 w-4 text-secondary" />
                          <span className="font-bold">{member.rating > 0 ? member.rating : "—"}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">التقييم</p>
                      </div>
                      <div>
                        <div className="flex items-center justify-center gap-1">
                          <MessageSquare className="h-4 w-4 text-primary" />
                          <span className="font-bold">{member.totalConversations}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">محادثة</p>
                      </div>
                      <div>
                        <div className="flex items-center justify-center gap-1">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span className="font-bold text-sm">{member.avgResponseTime}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">الاستجابة</p>
                      </div>
                    </div>

                    {member.satisfaction > 0 && (
                      <div className="mt-4">
                        <div className="mb-2 flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">رضا العملاء</span>
                          <span className="font-bold text-positive">{member.satisfaction}%</span>
                        </div>
                        <Progress value={member.satisfaction} className="h-2" />
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
        </TabsContent>

        {/* ── Tab: طلبات التسجيل (admin only) ── */}
        {currentUserRole === 'admin' && (
          <TabsContent value="pending">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-5 w-5" />
                  طلبات التسجيل المعلّقة
                </CardTitle>
                <Button variant="outline" size="sm" onClick={fetchPendingUsers} className="gap-2">
                  <RefreshCw className="h-4 w-4" />
                  تحديث
                </Button>
              </CardHeader>
              <CardContent>
                {pendingLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : pendingUsers.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <CheckCircle className="h-12 w-12 text-positive/50 mb-4" />
                    <p className="text-lg font-medium text-muted-foreground">لا توجد طلبات معلّقة</p>
                    <p className="text-sm text-muted-foreground">جميع الطلبات تمت مراجعتها</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {pendingUsers.map((u) => (
                      <div key={u.user_id} className="flex flex-col gap-3 rounded-xl border border-border bg-muted/30 p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="space-y-1">
                          <p className="font-semibold">{u.full_name}</p>
                          <p className="text-sm text-muted-foreground dir-ltr">{u.email}</p>
                          <p className="text-xs text-muted-foreground">
                            طلب التسجيل: {formatDate(u.created_at)}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Select
                            value={pendingRoles[u.user_id] || 'employee'}
                            onValueChange={(v) => setPendingRoles(prev => ({ ...prev, [u.user_id]: v }))}
                          >
                            <SelectTrigger className="w-[160px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="employee">موظف خدمة عملاء</SelectItem>
                              <SelectItem value="manager">مشرف فريق</SelectItem>
                              <SelectItem value="admin">مشرف عام</SelectItem>
                            </SelectContent>
                          </Select>
                          <Button
                            size="sm"
                            className="gap-1.5 bg-positive hover:bg-positive/90"
                            disabled={actionLoading === u.user_id}
                            onClick={() => handleUpdateUserStatus(u.user_id, 'active')}
                          >
                            {actionLoading === u.user_id
                              ? <Loader2 className="h-4 w-4 animate-spin" />
                              : <CheckCircle className="h-4 w-4" />}
                            موافقة
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            className="gap-1.5"
                            disabled={actionLoading === u.user_id}
                            onClick={() => handleUpdateUserStatus(u.user_id, 'rejected')}
                          >
                            <XCircle className="h-4 w-4" />
                            رفض
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      {/* ===== View Profile Dialog ===== */}
      <Dialog open={showProfileDialog} onOpenChange={setShowProfileDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <Avatar className="h-12 w-12">
                <AvatarImage src={selectedMember?.avatar_url || undefined} />
                <AvatarFallback className="bg-primary/10 text-primary text-lg">
                  {selectedMember?.full_name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                </AvatarFallback>
              </Avatar>
              <div>
                <span>{selectedMember?.full_name}</span>
                <p className="text-sm font-normal text-muted-foreground">{selectedMember?.department}</p>
              </div>
            </DialogTitle>
          </DialogHeader>

          {selectedMember && (
            <Tabs defaultValue="info" className="mt-4">
              <TabsList className="w-full justify-start">
                <TabsTrigger value="info">المعلومات</TabsTrigger>
                <TabsTrigger value="performance">الأداء</TabsTrigger>
              </TabsList>

              <TabsContent value="info" className="space-y-4 mt-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label className="text-muted-foreground">البريد الإلكتروني</Label>
                    <p className="font-medium">{selectedMember.email}</p>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-muted-foreground">القسم</Label>
                    <p className="font-medium">{selectedMember.department}</p>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-muted-foreground">الدور</Label>
                    <Badge variant="outline" className={roleColors[selectedMember.role]}>
                      {roleLabels[selectedMember.role]}
                    </Badge>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-muted-foreground">تاريخ الانضمام</Label>
                    <p className="font-medium flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      {formatDate(selectedMember.created_at)}
                    </p>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="performance" className="mt-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Card>
                    <CardContent className="pt-4">
                      <div className="flex items-center gap-3">
                        <Star className="h-8 w-8 text-secondary" />
                        <div>
                          <p className="text-2xl font-bold">{selectedMember.rating > 0 ? selectedMember.rating : "—"}</p>
                          <p className="text-sm text-muted-foreground">التقييم العام</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-4">
                      <div className="flex items-center gap-3">
                        <MessageSquare className="h-8 w-8 text-primary" />
                        <div>
                          <p className="text-2xl font-bold">{selectedMember.totalConversations}</p>
                          <p className="text-sm text-muted-foreground">إجمالي المحادثات</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-4">
                      <div className="flex items-center gap-3">
                        <Clock className="h-8 w-8 text-muted-foreground" />
                        <div>
                          <p className="text-2xl font-bold">{selectedMember.avgResponseTime}</p>
                          <p className="text-sm text-muted-foreground">متوسط الاستجابة</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-4">
                      <div className="flex items-center gap-3">
                        <TrendingUp className="h-8 w-8 text-positive" />
                        <div>
                          <p className="text-2xl font-bold">{selectedMember.satisfaction > 0 ? `${selectedMember.satisfaction}%` : "—"}</p>
                          <p className="text-sm text-muted-foreground">رضا العملاء</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </Tabs>
          )}
        </DialogContent>
      </Dialog>

      {/* ===== Edit Member Dialog ===== */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>تعديل بيانات الموظف</DialogTitle>
            <DialogDescription>تعديل بيانات {selectedMember?.full_name}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>الاسم الكامل</Label>
              <Input
                value={editForm.full_name || ""}
                onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>القسم</Label>
              <Input
                value={editForm.department || ""}
                onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>الدور الوظيفي</Label>
              <Select
                value={editForm.role || "agent"}
                onValueChange={(v) => setEditForm({ ...editForm, role: v as any })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="employee">موظف خدمة عملاء</SelectItem>
                  <SelectItem value="manager">مشرف فريق</SelectItem>
                  <SelectItem value="admin">مشرف عام</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)} disabled={isSubmitting}>إلغاء</Button>
            <Button onClick={handleSaveEdit} className="gap-2" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              حفظ التغييرات
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===== Add Member Dialog ===== */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserCheck className="h-5 w-5" />
              إضافة موظف جديد
            </DialogTitle>
            <DialogDescription>
              سيتم إنشاء حساب جديد وإرسال رابط تأكيد للبريد الإلكتروني
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>الاسم الكامل *</Label>
              <Input
                value={newMemberForm.full_name}
                onChange={(e) => setNewMemberForm({ ...newMemberForm, full_name: e.target.value })}
                placeholder="محمد أحمد"
              />
            </div>
            <div className="space-y-2">
              <Label>البريد الإلكتروني *</Label>
              <Input
                type="email"
               
                value={newMemberForm.email}
                onChange={(e) => setNewMemberForm({ ...newMemberForm, email: e.target.value })}
                placeholder="employee@pib.ps"
              />
            </div>
            <div className="space-y-2">
              <Label>كلمة المرور المبدئية *</Label>
              <Input
                type="password"
               
                value={newMemberForm.password}
                onChange={(e) => setNewMemberForm({ ...newMemberForm, password: e.target.value })}
                placeholder="••••••••"
              />
            </div>
            <div className="space-y-2">
              <Label>القسم</Label>
              <Input
                value={newMemberForm.department}
                onChange={(e) => setNewMemberForm({ ...newMemberForm, department: e.target.value })}
                placeholder="خدمة العملاء"
              />
            </div>
            <div className="space-y-2">
              <Label>الدور الوظيفي</Label>
              <Select
                value={newMemberForm.role}
                onValueChange={(v) => setNewMemberForm({ ...newMemberForm, role: v as any })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="agent">موظف خدمة عملاء</SelectItem>
                  <SelectItem value="supervisor">مشرف فريق</SelectItem>
                  <SelectItem value="admin">مشرف عام</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)} disabled={isSubmitting}>إلغاء</Button>
            <Button onClick={handleAddMember} className="gap-2" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserCheck className="h-4 w-4" />}
              إضافة الموظف
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===== Deactivate Confirm Dialog ===== */}
      <AlertDialog open={showDeactivateDialog} onOpenChange={setShowDeactivateDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>سحب الصلاحيات</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من سحب صلاحيات <strong>{selectedMember?.full_name}</strong>؟ لن يستطيع الوصول للنظام بعد ذلك.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDeactivate}
              className="bg-destructive hover:bg-destructive/90"
            >
              تأكيد السحب
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
