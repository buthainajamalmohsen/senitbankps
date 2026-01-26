import { useState, useMemo } from "react";
import {
  Search,
  Filter,
  MessageSquare,
  Clock,
  User,
  MoreVertical,
  Eye,
  Archive,
  Flag,
  CheckCircle,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SentimentBadge } from "@/components/dashboard/SentimentBadge";
import { ChannelIcon, type ChannelType } from "@/components/dashboard/ChannelIcon";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";

interface Conversation {
  id: string;
  customerName: string;
  lastMessage: string;
  time: string;
  channel: ChannelType;
  sentiment: "positive" | "neutral" | "negative";
  status: "active" | "pending" | "resolved";
  unreadCount: number;
  assignedTo: string;
}

const sampleConversations: Conversation[] = [
  {
    id: "1",
    customerName: "محمد أحمد",
    lastMessage: "لقد انتظرت أكثر من ساعة ولم أتلق أي رد! هذا غير مقبول",
    time: "منذ 5 دقائق",
    channel: "whatsapp",
    sentiment: "negative",
    status: "active",
    unreadCount: 3,
    assignedTo: "سارة خليل",
  },
  {
    id: "2",
    customerName: "فاطمة علي",
    lastMessage: "شكراً جزيلاً على المساعدة السريعة",
    time: "منذ 12 دقيقة",
    channel: "facebook",
    sentiment: "positive",
    status: "resolved",
    unreadCount: 0,
    assignedTo: "أحمد محمود",
  },
  {
    id: "3",
    customerName: "أحمد حسين",
    lastMessage: "أريد الاستفسار عن رسوم التحويل الدولي",
    time: "منذ 18 دقيقة",
    channel: "livechat",
    sentiment: "neutral",
    status: "pending",
    unreadCount: 1,
    assignedTo: "محمد سعيد",
  },
  {
    id: "4",
    customerName: "سلمى كريم",
    lastMessage: "المشكلة لم تُحل بعد والتطبيق لا يعمل",
    time: "منذ 25 دقيقة",
    channel: "whatsapp",
    sentiment: "negative",
    status: "active",
    unreadCount: 5,
    assignedTo: "سارة خليل",
  },
  {
    id: "5",
    customerName: "يوسف العلي",
    lastMessage: "أحتاج مساعدة في فتح حساب جديد",
    time: "منذ 30 دقيقة",
    channel: "instagram",
    sentiment: "neutral",
    status: "pending",
    unreadCount: 2,
    assignedTo: "ليلى أحمد",
  },
  {
    id: "6",
    customerName: "نور الدين",
    lastMessage: "خدمة ممتازة، شكراً لفريق الدعم",
    time: "منذ 45 دقيقة",
    channel: "facebook",
    sentiment: "positive",
    status: "resolved",
    unreadCount: 0,
    assignedTo: "أحمد محمود",
  },
  {
    id: "7",
    customerName: "هناء محمود",
    lastMessage: "متى سيتم تفعيل بطاقتي الجديدة؟",
    time: "منذ ساعة",
    channel: "livechat",
    sentiment: "neutral",
    status: "active",
    unreadCount: 1,
    assignedTo: "محمد سعيد",
  },
  {
    id: "8",
    customerName: "عمر خالد",
    lastMessage: "لماذا تم رفض طلب القرض الخاص بي؟",
    time: "منذ ساعتين",
    channel: "whatsapp",
    sentiment: "negative",
    status: "pending",
    unreadCount: 4,
    assignedTo: "سارة خليل",
  },
];

const statusLabels: Record<string, string> = {
  active: "نشط",
  pending: "قيد الانتظار",
  resolved: "تم الحل",
};

const statusColors: Record<string, string> = {
  active: "bg-primary text-primary-foreground",
  pending: "bg-secondary text-secondary-foreground",
  resolved: "bg-muted text-muted-foreground",
};

export function ConversationsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sentimentFilter, setSentimentFilter] = useState<string>("all");
  const [channelFilter, setChannelFilter] = useState<string>("all");

  const filteredConversations = useMemo(() => {
    return sampleConversations.filter((conv) => {
      const matchesSearch =
        conv.customerName.includes(searchQuery) ||
        conv.lastMessage.includes(searchQuery) ||
        conv.assignedTo.includes(searchQuery);

      const matchesStatus =
        statusFilter === "all" || conv.status === statusFilter;

      const matchesSentiment =
        sentimentFilter === "all" || conv.sentiment === sentimentFilter;

      const matchesChannel =
        channelFilter === "all" || conv.channel === channelFilter;

      return matchesSearch && matchesStatus && matchesSentiment && matchesChannel;
    });
  }, [searchQuery, statusFilter, sentimentFilter, channelFilter]);

  const stats = useMemo(() => ({
    total: sampleConversations.length,
    active: sampleConversations.filter((c) => c.status === "active").length,
    pending: sampleConversations.filter((c) => c.status === "pending").length,
    resolved: sampleConversations.filter((c) => c.status === "resolved").length,
  }), []);

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <MessageSquare className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-sm text-muted-foreground">إجمالي المحادثات</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <Clock className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.active}</p>
                <p className="text-sm text-muted-foreground">محادثات نشطة</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary/10">
                <Flag className="h-5 w-5 text-secondary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.pending}</p>
                <p className="text-sm text-muted-foreground">قيد الانتظار</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                <CheckCircle className="h-5 w-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.resolved}</p>
                <p className="text-sm text-muted-foreground">تم الحل</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search & Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-4 md:flex-row md:items-center">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="البحث في المحادثات..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pr-10"
              />
            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-2">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="الحالة" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الحالات</SelectItem>
                  <SelectItem value="active">نشط</SelectItem>
                  <SelectItem value="pending">قيد الانتظار</SelectItem>
                  <SelectItem value="resolved">تم الحل</SelectItem>
                </SelectContent>
              </Select>

              <Select value={sentimentFilter} onValueChange={setSentimentFilter}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="المشاعر" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع المشاعر</SelectItem>
                  <SelectItem value="positive">إيجابي</SelectItem>
                  <SelectItem value="neutral">محايد</SelectItem>
                  <SelectItem value="negative">سلبي</SelectItem>
                </SelectContent>
              </Select>

              <Select value={channelFilter} onValueChange={setChannelFilter}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="القناة" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع القنوات</SelectItem>
                  <SelectItem value="whatsapp">واتساب</SelectItem>
                  <SelectItem value="facebook">فيسبوك</SelectItem>
                  <SelectItem value="instagram">إنستغرام</SelectItem>
                  <SelectItem value="livechat">المحادثة المباشرة</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Conversations List */}
      <Card>
        <CardHeader className="border-b border-border">
          <CardTitle className="flex items-center justify-between">
            <span>المحادثات ({filteredConversations.length})</span>
            <Button variant="outline" size="sm" className="gap-2">
              <Filter className="h-4 w-4" />
              تصدير
            </Button>
          </CardTitle>
        </CardHeader>
        <ScrollArea className="h-[500px]">
          <div className="divide-y divide-border">
            {filteredConversations.length === 0 ? (
              <div className="flex h-40 items-center justify-center text-muted-foreground">
                لا توجد محادثات تطابق البحث
              </div>
            ) : (
              filteredConversations.map((conv) => (
                <div
                  key={conv.id}
                  className="flex cursor-pointer items-center gap-4 p-4 transition-colors hover:bg-muted/50"
                >
                  {/* Avatar */}
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                    <User className="h-6 w-6 text-primary" />
                  </div>

                  {/* Content */}
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{conv.customerName}</span>
                      <ChannelIcon channel={conv.channel} />
                      {conv.unreadCount > 0 && (
                        <Badge className="h-5 min-w-5 rounded-full p-0 text-center text-xs">
                          {conv.unreadCount}
                        </Badge>
                      )}
                    </div>
                    <p className="line-clamp-1 text-sm text-muted-foreground">
                      {conv.lastMessage}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>{conv.time}</span>
                      <span>•</span>
                      <span>{conv.assignedTo}</span>
                    </div>
                  </div>

                  {/* Status & Sentiment */}
                  <div className="flex items-center gap-2">
                    <SentimentBadge sentiment={conv.sentiment} />
                    <Badge className={statusColors[conv.status]}>
                      {statusLabels[conv.status]}
                    </Badge>
                  </div>

                  {/* Actions */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="bg-popover">
                      <DropdownMenuItem className="gap-2">
                        <Eye className="h-4 w-4" />
                        عرض المحادثة
                      </DropdownMenuItem>
                      <DropdownMenuItem className="gap-2">
                        <User className="h-4 w-4" />
                        تغيير المسؤول
                      </DropdownMenuItem>
                      <DropdownMenuItem className="gap-2">
                        <Archive className="h-4 w-4" />
                        أرشفة
                      </DropdownMenuItem>
                      <DropdownMenuItem className="gap-2">
                        <Flag className="h-4 w-4" />
                        تحديد كأولوية
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </Card>
    </div>
  );
}
