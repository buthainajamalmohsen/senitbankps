import { useState, useMemo, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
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
  Send,
  X,
  UserPlus,
  Download,
  RefreshCw,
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

interface Message {
  id: string;
  sender: "customer" | "agent";
  content: string;
  time: string;
}

interface Conversation {
  id: string;
  customerName: string;
  customerEmail?: string;
  lastMessage: string;
  time: string;
  channel: ChannelType;
  sentiment: "positive" | "neutral" | "negative";
  status: "active" | "pending" | "resolved";
  unreadCount: number;
  assignedTo: string;
  messages: Message[];
}

const sampleConversations: Conversation[] = [
  {
    id: "1",
    customerName: "محمد أحمد",
    customerEmail: "mohammed@example.com",
    lastMessage: "لقد انتظرت أكثر من ساعة ولم أتلق أي رد! هذا غير مقبول",
    time: "منذ 5 دقائق",
    channel: "whatsapp",
    sentiment: "negative",
    status: "active",
    unreadCount: 3,
    assignedTo: "سارة خليل",
    messages: [
      { id: "m1", sender: "customer", content: "السلام عليكم، أحتاج مساعدة بخصوص حسابي", time: "10:30 ص" },
      { id: "m2", sender: "agent", content: "وعليكم السلام، كيف يمكنني مساعدتك؟", time: "10:32 ص" },
      { id: "m3", sender: "customer", content: "لقد انتظرت أكثر من ساعة ولم أتلق أي رد! هذا غير مقبول", time: "11:35 ص" },
    ],
  },
  {
    id: "2",
    customerName: "فاطمة علي",
    customerEmail: "fatima@example.com",
    lastMessage: "شكراً جزيلاً على المساعدة السريعة",
    time: "منذ 12 دقيقة",
    channel: "facebook",
    sentiment: "positive",
    status: "resolved",
    unreadCount: 0,
    assignedTo: "أحمد محمود",
    messages: [
      { id: "m1", sender: "customer", content: "مرحباً، هل يمكنكم مساعدتي في تفعيل الخدمة؟", time: "9:00 ص" },
      { id: "m2", sender: "agent", content: "بالتأكيد، سأقوم بتفعيلها الآن", time: "9:02 ص" },
      { id: "m3", sender: "customer", content: "شكراً جزيلاً على المساعدة السريعة", time: "9:05 ص" },
    ],
  },
  {
    id: "3",
    customerName: "أحمد حسين",
    customerEmail: "ahmed.h@example.com",
    lastMessage: "أريد الاستفسار عن رسوم التحويل الدولي",
    time: "منذ 18 دقيقة",
    channel: "livechat",
    sentiment: "neutral",
    status: "pending",
    unreadCount: 1,
    assignedTo: "محمد سعيد",
    messages: [
      { id: "m1", sender: "customer", content: "أريد الاستفسار عن رسوم التحويل الدولي", time: "10:00 ص" },
    ],
  },
  {
    id: "4",
    customerName: "سلمى كريم",
    customerEmail: "salma@example.com",
    lastMessage: "المشكلة لم تُحل بعد والتطبيق لا يعمل",
    time: "منذ 25 دقيقة",
    channel: "whatsapp",
    sentiment: "negative",
    status: "active",
    unreadCount: 5,
    assignedTo: "سارة خليل",
    messages: [
      { id: "m1", sender: "customer", content: "التطبيق لا يعمل عندي", time: "9:30 ص" },
      { id: "m2", sender: "agent", content: "هل يمكنك إعادة تشغيل التطبيق؟", time: "9:35 ص" },
      { id: "m3", sender: "customer", content: "جربت ذلك ولم ينفع", time: "9:40 ص" },
      { id: "m4", sender: "agent", content: "سنعمل على حل المشكلة", time: "9:45 ص" },
      { id: "m5", sender: "customer", content: "المشكلة لم تُحل بعد والتطبيق لا يعمل", time: "10:00 ص" },
    ],
  },
  {
    id: "5",
    customerName: "يوسف العلي",
    customerEmail: "yousef@example.com",
    lastMessage: "أحتاج مساعدة في فتح حساب جديد",
    time: "منذ 30 دقيقة",
    channel: "instagram",
    sentiment: "neutral",
    status: "pending",
    unreadCount: 2,
    assignedTo: "ليلى أحمد",
    messages: [
      { id: "m1", sender: "customer", content: "مرحباً", time: "9:00 ص" },
      { id: "m2", sender: "customer", content: "أحتاج مساعدة في فتح حساب جديد", time: "9:01 ص" },
    ],
  },
  {
    id: "6",
    customerName: "نور الدين",
    customerEmail: "nour@example.com",
    lastMessage: "خدمة ممتازة، شكراً لفريق الدعم",
    time: "منذ 45 دقيقة",
    channel: "facebook",
    sentiment: "positive",
    status: "resolved",
    unreadCount: 0,
    assignedTo: "أحمد محمود",
    messages: [
      { id: "m1", sender: "customer", content: "خدمة ممتازة، شكراً لفريق الدعم", time: "8:30 ص" },
      { id: "m2", sender: "agent", content: "شكراً لك، سعداء بخدمتك!", time: "8:32 ص" },
    ],
  },
  {
    id: "7",
    customerName: "هناء محمود",
    customerEmail: "hanaa@example.com",
    lastMessage: "متى سيتم تفعيل بطاقتي الجديدة؟",
    time: "منذ ساعة",
    channel: "livechat",
    sentiment: "neutral",
    status: "active",
    unreadCount: 1,
    assignedTo: "محمد سعيد",
    messages: [
      { id: "m1", sender: "customer", content: "متى سيتم تفعيل بطاقتي الجديدة؟", time: "9:00 ص" },
    ],
  },
  {
    id: "8",
    customerName: "عمر خالد",
    customerEmail: "omar@example.com",
    lastMessage: "لماذا تم رفض طلب القرض الخاص بي؟",
    time: "منذ ساعتين",
    channel: "whatsapp",
    sentiment: "negative",
    status: "pending",
    unreadCount: 4,
    assignedTo: "سارة خليل",
    messages: [
      { id: "m1", sender: "customer", content: "لماذا تم رفض طلب القرض الخاص بي؟", time: "8:00 ص" },
      { id: "m2", sender: "customer", content: "أحتاج توضيح عاجل", time: "8:05 ص" },
      { id: "m3", sender: "customer", content: "هل من أحد هنا؟", time: "8:15 ص" },
      { id: "m4", sender: "customer", content: "أنتظر الرد", time: "8:30 ص" },
    ],
  },
];

const teamMembers = [
  "سارة خليل",
  "أحمد محمود",
  "محمد سعيد",
  "ليلى أحمد",
  "خالد منصور",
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
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sentimentFilter, setSentimentFilter] = useState<string>("all");
  const [channelFilter, setChannelFilter] = useState<string>("all");

  // Dialog states
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);
  const [replyMessage, setReplyMessage] = useState("");
  const [selectedAgent, setSelectedAgent] = useState("");

  useEffect(() => {
    fetchConversations();

    // Subscribe to new messages
    const channel = supabase
      .channel('conversations-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'conversations' }, () => fetchConversations())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'conversation_messages' }, () => fetchConversations())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchConversations = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('conversations' as any)
        .select('*, conversation_messages(*), profiles:user_id(full_name)')
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (data) {
        const mapped: Conversation[] = data.map((conv: any) => {
          const messages = (conv.conversation_messages || [])
            .sort((a: any, b: any) => new Date(a.sent_at).getTime() - new Date(b.sent_at).getTime())
            .map((m: any) => ({
              id: m.id,
              sender: m.sender_type === 'customer' ? 'customer' : 'agent',
              content: m.content,
              time: new Date(m.sent_at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
            }));

          const lastMsg = messages.length > 0 ? messages[messages.length - 1].content : "";

          return {
            id: conv.id,
            customerName: conv.customer_name || conv.customer_phone,
            customerEmail: "",
            lastMessage: lastMsg,
            time: new Date(conv.created_at).toLocaleDateString('ar-EG'),
            channel: (conv.channel || "whatsapp") as ChannelType,
            sentiment: (conv.sentiment?.toLowerCase() || "neutral") as any,
            status: conv.status === 'open' ? 'active' : conv.status === 'resolved' ? 'resolved' : 'pending',
            unreadCount: 0,
            assignedTo: conv.profiles?.full_name || "غير معين",
            messages
          };
        });
        setConversations(mapped);
      }
    } catch (error) {
      console.error("Error fetching conversations:", error);
      toast.error("خطأ في تحميل المحادثات");
    } finally {
      setLoading(false);
    }
  };

  const filteredConversations = useMemo(() => {
    return conversations.filter((conv) => {
      const matchesSearch =
        conv.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        conv.lastMessage.toLowerCase().includes(searchQuery.toLowerCase()) ||
        conv.assignedTo.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus =
        statusFilter === "all" || conv.status === statusFilter;

      const matchesSentiment =
        sentimentFilter === "all" || conv.sentiment === sentimentFilter;

      const matchesChannel =
        channelFilter === "all" || conv.channel === channelFilter;

      return matchesSearch && matchesStatus && matchesSentiment && matchesChannel;
    });
  }, [conversations, searchQuery, statusFilter, sentimentFilter, channelFilter]);

  const stats = useMemo(() => ({
    total: conversations.length,
    active: conversations.filter((c) => c.status === "active").length,
    pending: conversations.filter((c) => c.status === "pending").length,
    resolved: conversations.filter((c) => c.status === "resolved").length,
  }), [conversations]);

  const handleViewConversation = (conv: Conversation) => {
    setSelectedConversation(conv);
    setIsViewDialogOpen(true);
    // Mark as read
    setConversations(prev =>
      prev.map(c => c.id === conv.id ? { ...c, unreadCount: 0 } : c)
    );
  };

  const handleSendReply = async () => {
    if (!replyMessage.trim() || !selectedConversation) return;

    const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

    try {
      // Find the customer phone number (should be saved in our real data)
      // For now, let's assume we can get it from the database if needed, 
      // but the API endpoint /api/whatsapp/send takes 'to' and 'message'

      // We need to find the phone number for this conversation
      const { data: convData } = await supabase
        .from('conversations' as any)
        .select('customer_phone')
        .eq('id', selectedConversation.id)
        .single();

      if (!convData?.customer_phone) {
        throw new Error("رقم الهاتف غير موجود لهذه المحادثة");
      }

      const response = await fetch(`${API_URL}/api/whatsapp/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: convData.customer_phone,
          message: replyMessage,
          conversationId: selectedConversation.id
        })
      });

      if (!response.ok) throw new Error("فشل إرسال الرسالة عبر البوابة");

      const newMessage: Message = {
        id: `m${Date.now()}`,
        sender: "agent",
        content: replyMessage,
        time: new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
      };

      setConversations(prev =>
        prev.map(c =>
          c.id === selectedConversation.id
            ? {
              ...c,
              messages: [...c.messages, newMessage],
              lastMessage: replyMessage,
              time: "الآن",
            }
            : c
        )
      );

      setSelectedConversation(prev =>
        prev ? { ...prev, messages: [...prev.messages, newMessage] } : null
      );

      setReplyMessage("");
      toast.success("تم إرسال الرد بنجاح");
    } catch (error: any) {
      console.error("Send error:", error);
      toast.error(error.message || "فشل إرسال الرد");
    }
  };

  const handleAssignAgent = (conv: Conversation) => {
    setSelectedConversation(conv);
    setSelectedAgent(conv.assignedTo);
    setIsAssignDialogOpen(true);
  };

  const handleConfirmAssign = () => {
    if (!selectedAgent || !selectedConversation) return;

    setConversations(prev =>
      prev.map(c =>
        c.id === selectedConversation.id
          ? { ...c, assignedTo: selectedAgent }
          : c
      )
    );

    setIsAssignDialogOpen(false);
    toast.success(`تم تعيين المحادثة إلى ${selectedAgent}`);
  };

  const handleArchive = (conv: Conversation) => {
    setConversations(prev => prev.filter(c => c.id !== conv.id));
    toast.success("تم أرشفة المحادثة");
  };

  const handleMarkPriority = (conv: Conversation) => {
    setConversations(prev =>
      prev.map(c =>
        c.id === conv.id ? { ...c, status: "active" as const } : c
      )
    );
    toast.success("تم تحديد المحادثة كأولوية");
  };

  const handleMarkResolved = (conv: Conversation) => {
    setConversations(prev =>
      prev.map(c =>
        c.id === conv.id ? { ...c, status: "resolved" as const } : c
      )
    );
    toast.success("تم تحديد المحادثة كمحلولة");
  };

  const handleExport = () => {
    const data = JSON.stringify(filteredConversations, null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "conversations.json";
    a.click();
    toast.success("تم تصدير المحادثات");
  };

  const handleRefresh = () => {
    setConversations(sampleConversations);
    toast.success("تم تحديث المحادثات");
  };

  const clearFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setSentimentFilter("all");
    setChannelFilter("all");
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-4">
        <Card className="transition-all hover:shadow-card-hover">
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
        <Card className="transition-all hover:shadow-card-hover">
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
        <Card className="transition-all hover:shadow-card-hover">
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
        <Card className="transition-all hover:shadow-card-hover">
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
                placeholder="البحث في المحادثات (الاسم، الرسالة، المسؤول)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pr-10"
              />
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-2">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="الحالة" />
                </SelectTrigger>
                <SelectContent className="bg-popover">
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
                <SelectContent className="bg-popover">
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
                <SelectContent className="bg-popover">
                  <SelectItem value="all">جميع القنوات</SelectItem>
                  <SelectItem value="whatsapp">واتساب</SelectItem>
                  <SelectItem value="facebook">ماسنجر</SelectItem>
                  <SelectItem value="instagram">إنستغرام</SelectItem>
                  <SelectItem value="livechat">المحادثة المباشرة</SelectItem>
                </SelectContent>
              </Select>

              {(searchQuery || statusFilter !== "all" || sentimentFilter !== "all" || channelFilter !== "all") && (
                <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1">
                  <X className="h-4 w-4" />
                  مسح الفلاتر
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Conversations List */}
      <Card>
        <CardHeader className="border-b border-border">
          <CardTitle className="flex items-center justify-between">
            <span>المحادثات ({filteredConversations.length})</span>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={handleRefresh} className="gap-2">
                <RefreshCw className="h-4 w-4" />
                تحديث
              </Button>
              <Button variant="outline" size="sm" onClick={handleExport} className="gap-2">
                <Download className="h-4 w-4" />
                تصدير
              </Button>
            </div>
          </CardTitle>
        </CardHeader>
        <ScrollArea className="h-[500px]">
          <div className="divide-y divide-border">
            {filteredConversations.length === 0 ? (
              <div className="flex h-40 flex-col items-center justify-center gap-2 text-muted-foreground">
                <MessageSquare className="h-10 w-10" />
                <p>لا توجد محادثات تطابق البحث</p>
                <Button variant="link" size="sm" onClick={clearFilters}>
                  مسح الفلاتر
                </Button>
              </div>
            ) : (
              filteredConversations.map((conv) => (
                <div
                  key={conv.id}
                  className="flex cursor-pointer items-center gap-4 p-4 transition-colors hover:bg-muted/50"
                  onClick={() => handleViewConversation(conv)}
                >
                  {/* Avatar */}
                  <div className="relative flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                    <User className="h-6 w-6 text-primary" />
                    {conv.unreadCount > 0 && (
                      <span className="absolute -left-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-xs text-destructive-foreground">
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{conv.customerName}</span>
                      <ChannelIcon channel={conv.channel} size="sm" />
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
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="z-50 bg-popover">
                      <DropdownMenuItem
                        className="gap-2 cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleViewConversation(conv);
                        }}
                      >
                        <Eye className="h-4 w-4" />
                        عرض المحادثة
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="gap-2 cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAssignAgent(conv);
                        }}
                      >
                        <UserPlus className="h-4 w-4" />
                        تغيير المسؤول
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="gap-2 cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMarkPriority(conv);
                        }}
                      >
                        <Flag className="h-4 w-4" />
                        تحديد كأولوية
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="gap-2 cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMarkResolved(conv);
                        }}
                      >
                        <CheckCircle className="h-4 w-4" />
                        تحديد كمحلولة
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="gap-2 cursor-pointer text-destructive"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleArchive(conv);
                        }}
                      >
                        <Archive className="h-4 w-4" />
                        أرشفة
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </Card>

      {/* View Conversation Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-hidden">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                <User className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p>{selectedConversation?.customerName}</p>
                <p className="text-sm font-normal text-muted-foreground">
                  {selectedConversation?.customerEmail}
                </p>
              </div>
              <div className="mr-auto flex items-center gap-2">
                {selectedConversation && (
                  <>
                    <ChannelIcon channel={selectedConversation.channel} size="sm" />
                    <SentimentBadge sentiment={selectedConversation.sentiment} />
                  </>
                )}
              </div>
            </DialogTitle>
            <DialogDescription>
              المسؤول: {selectedConversation?.assignedTo} • {selectedConversation?.time}
            </DialogDescription>
          </DialogHeader>

          {/* Messages */}
          <ScrollArea className="h-[300px] rounded-lg border border-border bg-muted/30 p-4">
            <div className="space-y-4">
              {selectedConversation?.messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.sender === "agent" ? "justify-start" : "justify-end"}`}
                >
                  <div
                    className={`max-w-[80%] rounded-lg p-3 ${msg.sender === "agent"
                        ? "bg-primary text-primary-foreground"
                        : "bg-card border border-border"
                      }`}
                  >
                    <p className="text-sm">{msg.content}</p>
                    <p className={`mt-1 text-xs ${msg.sender === "agent" ? "text-primary-foreground/70" : "text-muted-foreground"
                      }`}>
                      {msg.time}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>

          {/* Reply Input */}
          <div className="flex gap-2">
            <Textarea
              placeholder="اكتب ردك هنا..."
              value={replyMessage}
              onChange={(e) => setReplyMessage(e.target.value)}
              className="min-h-[80px] resize-none"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSendReply();
                }
              }}
            />
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setIsViewDialogOpen(false)}>
              إغلاق
            </Button>
            <Button onClick={handleSendReply} disabled={!replyMessage.trim()} className="gap-2">
              <Send className="h-4 w-4" />
              إرسال الرد
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Assign Agent Dialog */}
      <Dialog open={isAssignDialogOpen} onOpenChange={setIsAssignDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>تغيير المسؤول</DialogTitle>
            <DialogDescription>
              اختر الموظف المسؤول عن هذه المحادثة
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            <Select value={selectedAgent} onValueChange={setSelectedAgent}>
              <SelectTrigger>
                <SelectValue placeholder="اختر الموظف" />
              </SelectTrigger>
              <SelectContent className="bg-popover">
                {teamMembers.map((member) => (
                  <SelectItem key={member} value={member}>
                    {member}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setIsAssignDialogOpen(false)}>
              إلغاء
            </Button>
            <Button onClick={handleConfirmAssign} disabled={!selectedAgent}>
              تأكيد التعيين
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
