import { useState, useMemo } from "react";
import { 
  Users, Phone, Mail, Star, MessageSquare, Clock, MoreVertical, 
  Search, Filter, Plus, Edit, Eye, UserX, UserCheck, X, Save,
  TrendingUp, Calendar, Award, ChevronDown
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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

interface TeamMember {
  id: number;
  name: string;
  role: string;
  email: string;
  phone: string;
  status: "online" | "busy" | "offline";
  rating: number;
  conversations: number;
  avgResponseTime: string;
  satisfaction: number;
  isActive: boolean;
  joinDate: string;
  skills: string[];
  bio: string;
}

const initialTeamMembers: TeamMember[] = [
  {
    id: 1,
    name: "سارة خليل",
    role: "موظفة خدمة عملاء",
    email: "sara.khalil@pib.ps",
    phone: "+970 599 111 222",
    status: "online",
    rating: 4.8,
    conversations: 156,
    avgResponseTime: "2.1 دقيقة",
    satisfaction: 94,
    isActive: true,
    joinDate: "2023-03-15",
    skills: ["خدمة العملاء", "حل المشكلات", "التواصل"],
    bio: "موظفة متميزة في خدمة العملاء مع خبرة 3 سنوات في القطاع المصرفي.",
  },
  {
    id: 2,
    name: "أحمد يوسف",
    role: "موظف خدمة عملاء",
    email: "ahmad.yousef@pib.ps",
    phone: "+970 599 333 444",
    status: "online",
    rating: 4.5,
    conversations: 132,
    avgResponseTime: "2.8 دقيقة",
    satisfaction: 89,
    isActive: true,
    joinDate: "2023-06-20",
    skills: ["خدمة العملاء", "المنتجات المصرفية"],
    bio: "خبرة في التعامل مع استفسارات العملاء المتعلقة بالحسابات والبطاقات.",
  },
  {
    id: 3,
    name: "لينا عمر",
    role: "موظفة خدمة عملاء",
    email: "lina.omar@pib.ps",
    phone: "+970 599 555 666",
    status: "busy",
    rating: 4.7,
    conversations: 145,
    avgResponseTime: "2.3 دقيقة",
    satisfaction: 92,
    isActive: true,
    joinDate: "2023-01-10",
    skills: ["خدمة العملاء", "اللغة الإنجليزية", "التحليل"],
    bio: "متخصصة في خدمة عملاء VIP والتعامل مع الحالات المعقدة.",
  },
  {
    id: 4,
    name: "محمود حسن",
    role: "موظف خدمة عملاء",
    email: "mahmoud.hassan@pib.ps",
    phone: "+970 599 777 888",
    status: "offline",
    rating: 4.3,
    conversations: 98,
    avgResponseTime: "3.2 دقيقة",
    satisfaction: 85,
    isActive: true,
    joinDate: "2023-09-05",
    skills: ["خدمة العملاء", "التقنية"],
    bio: "متخصص في الدعم التقني ومساعدة العملاء في استخدام التطبيقات.",
  },
  {
    id: 5,
    name: "نور الدين",
    role: "مشرف خدمة العملاء",
    email: "nour.aldin@pib.ps",
    phone: "+970 599 999 000",
    status: "online",
    rating: 4.9,
    conversations: 78,
    avgResponseTime: "1.8 دقيقة",
    satisfaction: 96,
    isActive: true,
    joinDate: "2022-05-12",
    skills: ["الإدارة", "التدريب", "تحليل الأداء"],
    bio: "مشرف فريق خدمة العملاء مع خبرة 5 سنوات في إدارة الفرق.",
  },
  {
    id: 6,
    name: "هبة سالم",
    role: "موظفة خدمة عملاء",
    email: "hiba.salem@pib.ps",
    phone: "+970 598 111 222",
    status: "online",
    rating: 4.6,
    conversations: 121,
    avgResponseTime: "2.5 دقيقة",
    satisfaction: 90,
    isActive: true,
    joinDate: "2023-04-18",
    skills: ["خدمة العملاء", "القروض", "التمويل"],
    bio: "متخصصة في استفسارات القروض والتمويل الإسلامي.",
  },
];

const getStatusBadge = (status: "online" | "busy" | "offline") => {
  const styles = {
    online: "bg-primary/10 text-primary border-primary/20",
    busy: "bg-amber-500/10 text-amber-600 border-amber-500/20",
    offline: "bg-muted text-muted-foreground border-border",
  };
  const labels = {
    online: "متصل",
    busy: "مشغول",
    offline: "غير متصل",
  };
  return (
    <Badge variant="outline" className={styles[status]}>
      <span className={`mr-1.5 h-2 w-2 rounded-full ${status === "online" ? "bg-primary animate-pulse" : status === "busy" ? "bg-amber-500" : "bg-muted-foreground"}`} />
      {labels[status]}
    </Badge>
  );
};

const memberConversations = [
  { id: 1, customer: "محمد أحمد", message: "استفسار عن الحساب", time: "منذ 5 دقائق", sentiment: "neutral" },
  { id: 2, customer: "فاطمة علي", message: "شكراً على المساعدة", time: "منذ 15 دقيقة", sentiment: "positive" },
  { id: 3, customer: "أحمد حسين", message: "مشكلة في التحويل", time: "منذ 30 دقيقة", sentiment: "negative" },
  { id: 4, customer: "سلمى كريم", message: "تفعيل البطاقة", time: "منذ ساعة", sentiment: "neutral" },
  { id: 5, customer: "عمر يوسف", message: "خدمة ممتازة", time: "منذ ساعتين", sentiment: "positive" },
];

export function TeamManagement() {
  const { toast } = useToast();
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(initialTeamMembers);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  
  // Dialogs state
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);
  const [showProfileDialog, setShowProfileDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showConversationsDialog, setShowConversationsDialog] = useState(false);
  const [showDeactivateDialog, setShowDeactivateDialog] = useState(false);
  
  // Edit form state
  const [editForm, setEditForm] = useState<Partial<TeamMember>>({});
  
  // New member form state
  const [newMemberForm, setNewMemberForm] = useState({
    name: "",
    email: "",
    phone: "",
    role: "موظف خدمة عملاء",
    bio: "",
  });

  // Filtered members
  const filteredMembers = useMemo(() => {
    return teamMembers.filter((member) => {
      const matchesSearch = member.name.includes(searchQuery) || 
                           member.email.includes(searchQuery) ||
                           member.role.includes(searchQuery);
      const matchesStatus = statusFilter === "all" || member.status === statusFilter;
      const matchesRole = roleFilter === "all" || member.role.includes(roleFilter);
      return matchesSearch && matchesStatus && matchesRole && member.isActive;
    });
  }, [teamMembers, searchQuery, statusFilter, roleFilter]);

  const onlineCount = teamMembers.filter((m) => m.status === "online" && m.isActive).length;
  const busyCount = teamMembers.filter((m) => m.status === "busy" && m.isActive).length;
  const activeCount = teamMembers.filter((m) => m.isActive).length;
  const avgRating = (teamMembers.filter(m => m.isActive).reduce((acc, m) => acc + m.rating, 0) / activeCount).toFixed(1);

  // Handle view profile
  const handleViewProfile = (member: TeamMember) => {
    setSelectedMember(member);
    setShowProfileDialog(true);
  };

  // Handle edit member
  const handleEditMember = (member: TeamMember) => {
    setSelectedMember(member);
    setEditForm({ ...member });
    setShowEditDialog(true);
  };

  // Handle save edit
  const handleSaveEdit = () => {
    if (selectedMember && editForm) {
      setTeamMembers(prev => prev.map(m => 
        m.id === selectedMember.id ? { ...m, ...editForm } as TeamMember : m
      ));
      setShowEditDialog(false);
      toast({
        title: "تم التحديث",
        description: `تم تحديث بيانات ${editForm.name} بنجاح`,
      });
    }
  };

  // Handle view conversations
  const handleViewConversations = (member: TeamMember) => {
    setSelectedMember(member);
    setShowConversationsDialog(true);
  };

  // Handle deactivate
  const handleDeactivate = (member: TeamMember) => {
    setSelectedMember(member);
    setShowDeactivateDialog(true);
  };

  // Confirm deactivate
  const handleConfirmDeactivate = () => {
    if (selectedMember) {
      setTeamMembers(prev => prev.map(m => 
        m.id === selectedMember.id ? { ...m, isActive: false } : m
      ));
      setShowDeactivateDialog(false);
      toast({
        title: "تم تعطيل الحساب",
        description: `تم تعطيل حساب ${selectedMember.name}`,
        variant: "destructive",
      });
    }
  };

  // Handle add new member
  const handleAddMember = () => {
    if (!newMemberForm.name || !newMemberForm.email) {
      toast({
        title: "خطأ",
        description: "يرجى ملء الحقول المطلوبة",
        variant: "destructive",
      });
      return;
    }

    const newMember: TeamMember = {
      id: Math.max(...teamMembers.map(m => m.id)) + 1,
      name: newMemberForm.name,
      email: newMemberForm.email,
      phone: newMemberForm.phone,
      role: newMemberForm.role,
      status: "offline",
      rating: 0,
      conversations: 0,
      avgResponseTime: "-",
      satisfaction: 0,
      isActive: true,
      joinDate: new Date().toISOString().split('T')[0],
      skills: [],
      bio: newMemberForm.bio,
    };

    setTeamMembers(prev => [...prev, newMember]);
    setShowAddDialog(false);
    setNewMemberForm({ name: "", email: "", phone: "", role: "موظف خدمة عملاء", bio: "" });
    toast({
      title: "تمت الإضافة",
      description: `تم إضافة ${newMember.name} إلى الفريق`,
    });
  };

  // Handle change status
  const handleChangeStatus = (memberId: number, newStatus: "online" | "busy" | "offline") => {
    setTeamMembers(prev => prev.map(m => 
      m.id === memberId ? { ...m, status: newStatus } : m
    ));
    toast({
      title: "تم تغيير الحالة",
      description: "تم تحديث حالة الموظف بنجاح",
    });
  };

  const clearFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setRoleFilter("all");
  };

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
                <p className="text-3xl font-bold gradient-text">{activeCount}</p>
                <p className="text-sm text-muted-foreground">إجمالي الفريق</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="hover-lift">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-positive/10">
                <span className="h-4 w-4 rounded-full bg-positive animate-pulse" />
              </div>
              <div>
                <p className="text-3xl font-bold text-positive">{onlineCount}</p>
                <p className="text-sm text-muted-foreground">متصلين الآن</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="hover-lift">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[hsl(45,90%,50%)]/10">
                <span className="h-4 w-4 rounded-full bg-[hsl(45,90%,50%)]" />
              </div>
              <div>
                <p className="text-3xl font-bold text-[hsl(45,90%,50%)]">{busyCount}</p>
                <p className="text-sm text-muted-foreground">مشغولين</p>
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

      {/* Team Members Grid */}
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            أعضاء الفريق
          </CardTitle>
          <Button onClick={() => setShowAddDialog(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            إضافة موظف
          </Button>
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
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[130px]">
                <SelectValue placeholder="الحالة" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الحالات</SelectItem>
                <SelectItem value="online">متصل</SelectItem>
                <SelectItem value="busy">مشغول</SelectItem>
                <SelectItem value="offline">غير متصل</SelectItem>
              </SelectContent>
            </Select>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="الدور" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الأدوار</SelectItem>
                <SelectItem value="موظف">موظف</SelectItem>
                <SelectItem value="مشرف">مشرف</SelectItem>
              </SelectContent>
            </Select>
            {(searchQuery || statusFilter !== "all" || roleFilter !== "all") && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1">
                <X className="h-4 w-4" />
                مسح الفلاتر
              </Button>
            )}
          </div>
        </div>

        <CardContent className="pt-6">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredMembers.map((member, index) => (
              <Card 
                key={member.id} 
                className="border border-border hover-lift animate-fade-in"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between">
                    <div className="flex gap-3">
                      <Avatar className="h-14 w-14 ring-2 ring-primary/20">
                        <AvatarFallback className="bg-primary/10 text-primary text-lg font-bold">
                          {member.name.split(" ").map((n) => n[0]).join("")}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <h4 className="font-bold text-lg">{member.name}</h4>
                        <p className="text-sm text-muted-foreground">{member.role}</p>
                        <div className="mt-1">
                          {getStatusBadge(member.status)}
                        </div>
                      </div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="hover:bg-primary/10">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem onClick={() => handleViewProfile(member)} className="gap-2">
                          <Eye className="h-4 w-4" />
                          عرض الملف الشخصي
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleEditMember(member)} className="gap-2">
                          <Edit className="h-4 w-4" />
                          تعديل البيانات
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleViewConversations(member)} className="gap-2">
                          <MessageSquare className="h-4 w-4" />
                          عرض المحادثات
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="gap-2">
                          <span className="text-sm">تغيير الحالة:</span>
                        </DropdownMenuItem>
                <DropdownMenuItem 
                          onClick={() => handleChangeStatus(member.id, "online")}
                          className="gap-2 pr-6"
                        >
                          <span className="h-2 w-2 rounded-full bg-[hsl(145,60%,50%)]" />
                          متصل
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          onClick={() => handleChangeStatus(member.id, "busy")}
                          className="gap-2 pr-6"
                        >
                          <span className="h-2 w-2 rounded-full bg-[hsl(45,90%,50%)]" />
                          مشغول
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          onClick={() => handleChangeStatus(member.id, "offline")}
                          className="gap-2 pr-6"
                        >
                          <span className="h-2 w-2 rounded-full bg-muted-foreground" />
                          غير متصل
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem 
                          onClick={() => handleDeactivate(member)} 
                          className="gap-2 text-destructive focus:text-destructive"
                        >
                          <UserX className="h-4 w-4" />
                          تعطيل الحساب
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  <div className="mt-4 space-y-2">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
                      <Mail className="h-4 w-4" />
                      <span dir="ltr" className="truncate">{member.email}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
                      <Phone className="h-4 w-4" />
                      <span dir="ltr">{member.phone}</span>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 border-t border-border pt-4 text-center">
                    <div className="hover-scale cursor-default">
                      <div className="flex items-center justify-center gap-1">
                        <Star className="h-4 w-4 text-secondary" />
                        <span className="font-bold text-lg">{member.rating}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">التقييم</p>
                    </div>
                    <div className="hover-scale cursor-default">
                      <div className="flex items-center justify-center gap-1">
                        <MessageSquare className="h-4 w-4 text-primary" />
                        <span className="font-bold text-lg">{member.conversations}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">محادثة</p>
                    </div>
                    <div className="hover-scale cursor-default">
                      <div className="flex items-center justify-center gap-1">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <span className="font-bold text-sm">{member.avgResponseTime}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">الاستجابة</p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">رضا العملاء</span>
                      <span className="font-bold text-positive">{member.satisfaction}%</span>
                    </div>
                    <Progress value={member.satisfaction} className="h-2" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {filteredMembers.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Users className="h-12 w-12 text-muted-foreground/50 mb-4" />
              <p className="text-lg font-medium text-muted-foreground">لا توجد نتائج</p>
              <p className="text-sm text-muted-foreground">جرب تغيير معايير البحث</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* View Profile Dialog */}
      <Dialog open={showProfileDialog} onOpenChange={setShowProfileDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <Avatar className="h-12 w-12">
                <AvatarFallback className="bg-primary/10 text-primary text-lg">
                  {selectedMember?.name.split(" ").map((n) => n[0]).join("")}
                </AvatarFallback>
              </Avatar>
              <div>
                <span>{selectedMember?.name}</span>
                <p className="text-sm font-normal text-muted-foreground">{selectedMember?.role}</p>
              </div>
            </DialogTitle>
          </DialogHeader>
          
          {selectedMember && (
            <Tabs defaultValue="info" className="mt-4">
              <TabsList className="w-full justify-start">
                <TabsTrigger value="info">المعلومات الأساسية</TabsTrigger>
                <TabsTrigger value="performance">الأداء</TabsTrigger>
                <TabsTrigger value="skills">المهارات</TabsTrigger>
              </TabsList>
              
              <TabsContent value="info" className="space-y-4 mt-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label className="text-muted-foreground">البريد الإلكتروني</Label>
                    <p className="font-medium" dir="ltr">{selectedMember.email}</p>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-muted-foreground">رقم الهاتف</Label>
                    <p className="font-medium" dir="ltr">{selectedMember.phone}</p>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-muted-foreground">تاريخ الانضمام</Label>
                    <p className="font-medium flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      {selectedMember.joinDate}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-muted-foreground">الحالة</Label>
                    <div>{getStatusBadge(selectedMember.status)}</div>
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-muted-foreground">نبذة</Label>
                  <p className="text-sm">{selectedMember.bio}</p>
                </div>
              </TabsContent>
              
              <TabsContent value="performance" className="mt-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Card>
                    <CardContent className="pt-4">
                      <div className="flex items-center gap-3">
                        <Star className="h-8 w-8 text-secondary" />
                        <div>
                          <p className="text-2xl font-bold">{selectedMember.rating}</p>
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
                          <p className="text-2xl font-bold">{selectedMember.conversations}</p>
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
                          <p className="text-2xl font-bold">{selectedMember.satisfaction}%</p>
                          <p className="text-sm text-muted-foreground">رضا العملاء</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
              
              <TabsContent value="skills" className="mt-4">
                <div className="flex flex-wrap gap-2">
                  {selectedMember.skills.map((skill, index) => (
                    <Badge key={index} variant="secondary" className="text-sm py-1 px-3">
                      <Award className="h-3 w-3 ml-1" />
                      {skill}
                    </Badge>
                  ))}
                </div>
              </TabsContent>
            </Tabs>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Member Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>تعديل بيانات الموظف</DialogTitle>
            <DialogDescription>
              قم بتعديل بيانات {selectedMember?.name}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>الاسم</Label>
              <Input
                value={editForm.name || ""}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>البريد الإلكتروني</Label>
              <Input
                type="email"
                dir="ltr"
                value={editForm.email || ""}
                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>رقم الهاتف</Label>
              <Input
                dir="ltr"
                value={editForm.phone || ""}
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>الدور الوظيفي</Label>
              <Select 
                value={editForm.role || ""} 
                onValueChange={(value) => setEditForm({ ...editForm, role: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="موظف خدمة عملاء">موظف خدمة عملاء</SelectItem>
                  <SelectItem value="موظفة خدمة عملاء">موظفة خدمة عملاء</SelectItem>
                  <SelectItem value="مشرف خدمة العملاء">مشرف خدمة العملاء</SelectItem>
                  <SelectItem value="مديرة خدمة العملاء">مديرة خدمة العملاء</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>نبذة</Label>
              <Textarea
                value={editForm.bio || ""}
                onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                rows={3}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>إلغاء</Button>
            <Button onClick={handleSaveEdit} className="gap-2">
              <Save className="h-4 w-4" />
              حفظ التغييرات
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Member Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserCheck className="h-5 w-5" />
              إضافة موظف جديد
            </DialogTitle>
            <DialogDescription>
              أضف موظفاً جديداً إلى فريق خدمة العملاء
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>الاسم الكامل *</Label>
              <Input
                value={newMemberForm.name}
                onChange={(e) => setNewMemberForm({ ...newMemberForm, name: e.target.value })}
                placeholder="أدخل اسم الموظف"
              />
            </div>
            <div className="space-y-2">
              <Label>البريد الإلكتروني *</Label>
              <Input
                type="email"
                dir="ltr"
                value={newMemberForm.email}
                onChange={(e) => setNewMemberForm({ ...newMemberForm, email: e.target.value })}
                placeholder="example@pib.ps"
              />
            </div>
            <div className="space-y-2">
              <Label>رقم الهاتف</Label>
              <Input
                dir="ltr"
                value={newMemberForm.phone}
                onChange={(e) => setNewMemberForm({ ...newMemberForm, phone: e.target.value })}
                placeholder="+970 5XX XXX XXX"
              />
            </div>
            <div className="space-y-2">
              <Label>الدور الوظيفي</Label>
              <Select 
                value={newMemberForm.role} 
                onValueChange={(value) => setNewMemberForm({ ...newMemberForm, role: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="موظف خدمة عملاء">موظف خدمة عملاء</SelectItem>
                  <SelectItem value="موظفة خدمة عملاء">موظفة خدمة عملاء</SelectItem>
                  <SelectItem value="مشرف خدمة العملاء">مشرف خدمة العملاء</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>نبذة مختصرة</Label>
              <Textarea
                value={newMemberForm.bio}
                onChange={(e) => setNewMemberForm({ ...newMemberForm, bio: e.target.value })}
                placeholder="نبذة مختصرة عن الموظف..."
                rows={3}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>إلغاء</Button>
            <Button onClick={handleAddMember} className="gap-2">
              <Plus className="h-4 w-4" />
              إضافة الموظف
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Conversations Dialog */}
      <Dialog open={showConversationsDialog} onOpenChange={setShowConversationsDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              محادثات {selectedMember?.name}
            </DialogTitle>
            <DialogDescription>
              آخر المحادثات التي أجراها الموظف
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-3 max-h-[400px] overflow-y-auto py-4">
            {memberConversations.map((conv) => (
              <div 
                key={conv.id} 
                className="flex items-start gap-3 p-4 rounded-lg border border-border hover:bg-accent/50 transition-colors"
              >
                <Avatar className="h-10 w-10">
                  <AvatarFallback className="bg-primary/10 text-primary text-sm">
                    {conv.customer.split(" ").map((n) => n[0]).join("")}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium">{conv.customer}</h4>
                    <span className="text-xs text-muted-foreground">{conv.time}</span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{conv.message}</p>
                </div>
                <Badge 
                  variant="outline" 
                  className={
                    conv.sentiment === "positive" ? "bg-positive/10 text-positive border-positive/20" :
                    conv.sentiment === "negative" ? "bg-destructive/10 text-destructive border-destructive/20" :
                    "bg-muted text-muted-foreground border-border"
                  }
                >
                  {conv.sentiment === "positive" ? "إيجابي" : conv.sentiment === "negative" ? "سلبي" : "محايد"}
                </Badge>
              </div>
            ))}
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConversationsDialog(false)}>إغلاق</Button>
            <Button className="gap-2">
              <Eye className="h-4 w-4" />
              عرض جميع المحادثات
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Deactivate Confirmation Dialog */}
      <AlertDialog open={showDeactivateDialog} onOpenChange={setShowDeactivateDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <UserX className="h-5 w-5" />
              تعطيل حساب الموظف
            </AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من تعطيل حساب <strong>{selectedMember?.name}</strong>؟
              <br />
              لن يتمكن الموظف من تسجيل الدخول أو استقبال المحادثات.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleConfirmDeactivate}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              تأكيد التعطيل
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
