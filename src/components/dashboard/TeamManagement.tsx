import { Users, Phone, Mail, Star, MessageSquare, Clock, MoreVertical } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const teamMembers = [
  {
    id: 1,
    name: "سارة خليل",
    role: "موظفة خدمة عملاء",
    email: "sara.khalil@pib.ps",
    phone: "+970 599 111 222",
    status: "online" as const,
    rating: 4.8,
    conversations: 156,
    avgResponseTime: "2.1 دقيقة",
    satisfaction: 94,
  },
  {
    id: 2,
    name: "أحمد يوسف",
    role: "موظف خدمة عملاء",
    email: "ahmad.yousef@pib.ps",
    phone: "+970 599 333 444",
    status: "online" as const,
    rating: 4.5,
    conversations: 132,
    avgResponseTime: "2.8 دقيقة",
    satisfaction: 89,
  },
  {
    id: 3,
    name: "لينا عمر",
    role: "موظفة خدمة عملاء",
    email: "lina.omar@pib.ps",
    phone: "+970 599 555 666",
    status: "busy" as const,
    rating: 4.7,
    conversations: 145,
    avgResponseTime: "2.3 دقيقة",
    satisfaction: 92,
  },
  {
    id: 4,
    name: "محمود حسن",
    role: "موظف خدمة عملاء",
    email: "mahmoud.hassan@pib.ps",
    phone: "+970 599 777 888",
    status: "offline" as const,
    rating: 4.3,
    conversations: 98,
    avgResponseTime: "3.2 دقيقة",
    satisfaction: 85,
  },
  {
    id: 5,
    name: "نور الدين",
    role: "مشرف خدمة العملاء",
    email: "nour.aldin@pib.ps",
    phone: "+970 599 999 000",
    status: "online" as const,
    rating: 4.9,
    conversations: 78,
    avgResponseTime: "1.8 دقيقة",
    satisfaction: 96,
  },
  {
    id: 6,
    name: "هبة سالم",
    role: "موظفة خدمة عملاء",
    email: "hiba.salem@pib.ps",
    phone: "+970 598 111 222",
    status: "online" as const,
    rating: 4.6,
    conversations: 121,
    avgResponseTime: "2.5 دقيقة",
    satisfaction: 90,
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
      <span className={`mr-1.5 h-2 w-2 rounded-full ${status === "online" ? "bg-primary" : status === "busy" ? "bg-amber-500" : "bg-muted-foreground"}`} />
      {labels[status]}
    </Badge>
  );
};

export function TeamManagement() {
  const onlineCount = teamMembers.filter((m) => m.status === "online").length;
  const busyCount = teamMembers.filter((m) => m.status === "busy").length;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{teamMembers.length}</p>
                <p className="text-sm text-muted-foreground">إجمالي الفريق</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <span className="h-3 w-3 rounded-full bg-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{onlineCount}</p>
                <p className="text-sm text-muted-foreground">متصلين الآن</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10">
                <span className="h-3 w-3 rounded-full bg-amber-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{busyCount}</p>
                <p className="text-sm text-muted-foreground">مشغولين</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <Star className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">4.6</p>
                <p className="text-sm text-muted-foreground">متوسط التقييم</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Team Members Grid */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            أعضاء الفريق
          </CardTitle>
          <Button>+ إضافة موظف</Button>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {teamMembers.map((member) => (
              <Card key={member.id} className="border border-border">
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between">
                    <div className="flex gap-3">
                      <Avatar className="h-12 w-12">
                        <AvatarFallback className="bg-primary/10 text-primary">
                          {member.name.split(" ").map((n) => n[0]).join("")}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <h4 className="font-bold">{member.name}</h4>
                        <p className="text-sm text-muted-foreground">{member.role}</p>
                        {getStatusBadge(member.status)}
                      </div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem>عرض الملف الشخصي</DropdownMenuItem>
                        <DropdownMenuItem>تعديل البيانات</DropdownMenuItem>
                        <DropdownMenuItem>عرض المحادثات</DropdownMenuItem>
                        <DropdownMenuItem className="text-destructive">تعطيل الحساب</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  <div className="mt-4 space-y-3">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Mail className="h-4 w-4" />
                      <span dir="ltr">{member.email}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Phone className="h-4 w-4" />
                      <span dir="ltr">{member.phone}</span>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 border-t border-border pt-4 text-center">
                    <div>
                      <div className="flex items-center justify-center gap-1">
                        <Star className="h-3 w-3 text-amber-500" />
                        <span className="font-bold">{member.rating}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">التقييم</p>
                    </div>
                    <div>
                      <div className="flex items-center justify-center gap-1">
                        <MessageSquare className="h-3 w-3 text-primary" />
                        <span className="font-bold">{member.conversations}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">محادثة</p>
                    </div>
                    <div>
                      <div className="flex items-center justify-center gap-1">
                        <Clock className="h-3 w-3 text-muted-foreground" />
                        <span className="font-bold">{member.avgResponseTime}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">الاستجابة</p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">رضا العملاء</span>
                      <span className="font-medium">{member.satisfaction}%</span>
                    </div>
                    <Progress value={member.satisfaction} className="h-2" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
