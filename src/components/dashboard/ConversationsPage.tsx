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
  Users,
  Download,
  RefreshCw,
  Sparkles,
  ShieldAlert,
  AlertTriangle,
  Building2,
  CircleDot,
  FileBox,
  MoreHorizontal,
  Star,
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
  mediaType?: string;
  mediaId?: string;
  mediaUrl?: string;
  transcription?: string;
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
  category?: string;
  metadata?: any;
  lastMessageAt: number;
}

// Conversations are loaded from Supabase dynamically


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
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  // Dialog states
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);
  const [replyMessage, setReplyMessage] = useState("");
  const [selectedAgent, setSelectedAgent] = useState("");

  const [currentUserName, setCurrentUserName] = useState("Bank Representative");
  const [teamMembers, setTeamMembers] = useState<string[]>([]);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluationResult, setEvaluationResult] = useState<any>(null);
  const [suggestedReplies, setSuggestedReplies] = useState<string[]>([]);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [sessionToken, setSessionToken] = useState<string>("");
  const [currentTime, setCurrentTime] = useState(Date.now());

  // Update current time every minute to refresh "Very New" status
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.access_token) setSessionToken(session.access_token);
    });
  }, []);

  // Apply pending filter from chart navigation
  useEffect(() => {
    const filterType = sessionStorage.getItem('pendingFilterType');
    const filterValue = sessionStorage.getItem('pendingFilterValue');
    if (filterType && filterValue) {
      sessionStorage.removeItem('pendingFilterType');
      sessionStorage.removeItem('pendingFilterValue');
      if (filterType === 'category') setCategoryFilter(filterValue);
      else if (filterType === 'status') setStatusFilter(filterValue);
    }
  }, []);

  useEffect(() => {
    fetchConversations();
    fetchTeamMembers();
    fetchCurrentUser();

    // Subscribe to realtime
    const channel = supabase
      .channel('conversations-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'conversation_messages' }, (payload) => {
        handleRealtimeMessage(payload.new);
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'conversations' }, (payload) => {
        handleRealtimeConversationUpdate(payload.new);
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, (payload) => {
        const notif = payload.new;
        if (notif.type === 'urgent' || notif.type === 'warning') {
          toast.error(`${notif.title}\n${notif.message}`, { duration: 6000 });
        } else {
          toast.info(`${notif.title}\n${notif.message}`);
        }
      })
      .subscribe();

    // Fallback: poll every 5 seconds to catch any messages missed by real-time
    const pollInterval = setInterval(async () => {
      try {
        const { data, error } = await supabase
          .from('conversations' as any)
          .select('*, conversation_messages(*)')
          .order('created_at', { ascending: false });

        const { data: profilesData } = await supabase
          .from('profiles' as any)
          .select('user_id, full_name');

        const profilesMap: Record<string, string> = {};
        if (profilesData) {
          (profilesData as any[]).forEach(p => { profilesMap[p.user_id] = p.full_name; });
        }

        if (!error && data) {
          const mapped: Conversation[] = data.map((conv: any) => {
            const messages = (conv.conversation_messages || [])
              .sort((a: any, b: any) => new Date(a.sent_at).getTime() - new Date(b.sent_at).getTime())
              .map((m: any) => ({
                id: m.id,
                sender: m.sender_type === 'customer' ? 'customer' : 'agent',
                content: m.content,
                mediaType: m.media_type,
                mediaId: m.media_id,
                mediaUrl: m.media_url,
                transcription: m.transcription,
                time: m.sent_at && !isNaN(new Date(m.sent_at).getTime())
                  ? new Date(m.sent_at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
                  : "غير معروف"
              }));
            const lastMsg = messages.length > 0 ? messages[messages.length - 1].content : "";
            let displayTime = "غير معروف";
            if (conv.created_at) {
              const date = new Date(conv.created_at);
              if (!isNaN(date.getTime())) displayTime = date.toLocaleDateString('ar-EG');
            }
            return {
              id: conv.id,
              customerName: conv.customer_name || conv.customer_phone || "عميل غير معروف",
              customerEmail: "",
              lastMessage: lastMsg,
              time: displayTime,
              channel: (conv.channel || "whatsapp") as ChannelType,
              sentiment: conv.sentiment ? conv.sentiment.toLowerCase() : null,
              status: conv.status === 'open' ? 'active' : conv.status === 'resolved' ? 'resolved' : 'pending',
              unreadCount: 0,
              assignedTo: profilesMap[conv.user_id] || "غير معين",
              messages,
              category: conv.category,
              metadata: conv.metadata,
              lastMessageAt: conv.conversation_messages && conv.conversation_messages.length > 0
                ? Math.max(...conv.conversation_messages.map((m: any) => new Date(m.sent_at || 0).getTime()))
                : new Date(conv.created_at || 0).getTime()
            };
          });

          // Only update if there are actual changes (new messages)
          setConversations(prev => {
            const hasChanges = mapped.some(newConv => {
              const oldConv = prev.find(c => c.id === newConv.id);
              return !oldConv || oldConv.messages.length !== newConv.messages.length;
            });
            if (!hasChanges) return prev;

            // Update conversations but preserve selected conversation messages
            setSelectedConversation(prevSelected => {
              if (!prevSelected) return prevSelected;
              const updated = mapped.find(c => c.id === prevSelected.id);
              if (!updated) return prevSelected;
              if (updated.messages.length > prevSelected.messages.length) {
                return updated;
              }
              return prevSelected;
            });

            return mapped;
          });
        }
      } catch (e) {
        // Silent poll - don't show errors
      }
    }, 5000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(pollInterval);
    };
  }, []);

  useEffect(() => {
    const handleOpenConversation = (event: any) => {
      const conversationId = event.detail?.id;
      if (!conversationId) return;

      const conv = conversations.find(c => c.id === conversationId);
      if (conv) {
        handleViewConversation(conv);
      } else {
        // If not found in current list, wait a bit or could fetch, 
        // but for now let's hope it's loaded
        console.log("Conversation not found for ID:", conversationId);
      }
    };

    window.addEventListener('open-conversation', handleOpenConversation as EventListener);
    return () => window.removeEventListener('open-conversation', handleOpenConversation as EventListener);
  }, [conversations]);


  const handleRealtimeMessage = (newMsg: any) => {
    const formattedMsg: Message = {
      id: newMsg.id,
      sender: newMsg.sender_type === 'customer' ? 'customer' : 'agent',
      content: newMsg.content,
      mediaType: newMsg.media_type,
      mediaId: newMsg.media_id,
      mediaUrl: newMsg.media_url,
      transcription: newMsg.transcription,
      time: new Date(newMsg.sent_at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
    };

    setConversations(prev => prev.map(conv => {
      if (conv.id === newMsg.conversation_id) {
        // Prevent duplicate messages if already inserted locally
        if (conv.messages.some(m => m.id === newMsg.id)) return conv;

        const updatedMessages = [...conv.messages, formattedMsg];
        return {
          ...conv,
          messages: updatedMessages,
          lastMessage: formattedMsg.content,
          time: "الآن",
          lastMessageAt: new Date().getTime()
        };
      }
      return conv;
    }));

    // Update selected conversation if it's the one receiving the message
    setSelectedConversation(prev => {
      if (prev && prev.id === newMsg.conversation_id) {
        if (prev.messages.some(m => m.id === newMsg.id)) return prev;

        const updated = {
          ...prev,
          messages: [...prev.messages, formattedMsg]
        };
        // Auto-fetch suggestions if message is from customer
        if (formattedMsg.sender === 'customer') {
          fetchSuggestedReplies(updated);
        }
        return updated;
      }
      return prev;
    });
  };

  const handleRealtimeConversationUpdate = (updatedConv: any) => {
    setConversations(prev => prev.map(conv => {
      if (conv.id === updatedConv.id) {
        return {
          ...conv,
          status: updatedConv.status === 'open' ? 'active' : updatedConv.status === 'resolved' ? 'resolved' : 'pending',
          sentiment: updatedConv.sentiment ? updatedConv.sentiment.toLowerCase() : null,
          assignedTo: teamMembers.find(m => m === updatedConv.assigned_to) || conv.assignedTo,
          category: updatedConv.category,
          metadata: updatedConv.metadata,
          lastMessageAt: new Date(updatedConv.updated_at || updatedConv.created_at || Date.now()).getTime()
        };
      }
      return conv;
    }));
  };

  const fetchSuggestedReplies = async (conv: Conversation) => {
    setIsSuggesting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const API_URL = import.meta.env.VITE_API_URL || "https://eagles-towers-lamb-stranger.trycloudflare.com";

      const response = await fetch(`${API_URL}/api/suggest-replies`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`
        },
        body: JSON.stringify({ conversation: conv })
      });

      if (response.ok) {
        const data = await response.json();
        setSuggestedReplies(data.suggestions?.suggestions || []);
      }
    } catch (error) {
      console.error("Error fetching suggestions:", error);
    } finally {
      setIsSuggesting(false);
    }
  };

  const fetchTeamMembers = async () => {
    const { data } = await supabase
      .from('profiles' as any)
      .select('full_name')
      .order('full_name');
    if (data) setTeamMembers((data as any[]).map(p => p.full_name).filter(Boolean));
  };

  const fetchCurrentUser = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user?.id) {
      const { data } = await supabase
        .from('profiles' as any)
        .select('full_name')
        .eq('user_id', session.user.id)
        .single();
      if (data && (data as any).full_name) {
        setCurrentUserName((data as any).full_name);
      }
    }
  };

  const fetchConversations = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('conversations' as any)
        .select('*, conversation_messages(*)')
        .order('created_at', { ascending: false });

      const { data: profilesData } = await supabase
        .from('profiles' as any)
        .select('user_id, full_name');

      const profilesMap: Record<string, string> = {};
      if (profilesData) {
        (profilesData as any[]).forEach(p => {
          profilesMap[p.user_id] = p.full_name;
        });
      }

      if (error) throw error;

      if (data) {
        const mapped: Conversation[] = data.map((conv: any) => {
          const messages = (conv.conversation_messages || [])
            .sort((a: any, b: any) => {
              const dateA = a.sent_at ? new Date(a.sent_at).getTime() : 0;
              const dateB = b.sent_at ? new Date(b.sent_at).getTime() : 0;
              return dateA - dateB;
            })
            .map((m: any) => ({
              id: m.id,
              sender: m.sender_type === 'customer' ? 'customer' : 'agent',
              content: m.content,
              mediaType: m.media_type,
              mediaId: m.media_id,
              mediaUrl: m.media_url,
              transcription: m.transcription,
              time: m.sent_at && !isNaN(new Date(m.sent_at).getTime())
                ? new Date(m.sent_at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
                : "غير معروف"
            }));

          const lastMsg = messages.length > 0 ? messages[messages.length - 1].content : "";

          // Safe date parsing for conv.created_at
          let displayTime = "غير معروف";
          if (conv.created_at) {
            const date = new Date(conv.created_at);
            if (!isNaN(date.getTime())) {
              displayTime = date.toLocaleDateString('ar-EG');
            }
          }

          return {
            id: conv.id,
            customerName: conv.customer_name || conv.customer_phone || "عميل غير معروف",
            customerEmail: "",
            lastMessage: lastMsg,
            time: displayTime,
            channel: (conv.channel || "whatsapp") as ChannelType,
            sentiment: conv.sentiment ? conv.sentiment.toLowerCase() : null,
            status: conv.status === 'open' ? 'active' : conv.status === 'resolved' ? 'resolved' : 'pending',
            unreadCount: 0,
            assignedTo: profilesMap[conv.user_id] || "غير معين",
            messages,
            category: conv.category,
            metadata: conv.metadata,
            lastMessageAt: conv.conversation_messages && conv.conversation_messages.length > 0
              ? Math.max(...conv.conversation_messages.map((m: any) => new Date(m.sent_at || 0).getTime()))
              : new Date(conv.created_at || 0).getTime()
          };
        });
        setConversations(mapped);
      }
    } catch (error: any) {
      console.error("Error fetching conversations:", error);
      toast.error(`خطأ في تحميل المحادثات: ${error.message || "سبب غير معروف"}`);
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

      const matchesStatus = statusFilter === "all" || conv.status === statusFilter;
      const matchesSentiment = sentimentFilter === "all" || conv.sentiment === sentimentFilter;
      const matchesChannel = channelFilter === "all" || conv.channel === channelFilter;
      const matchesCategory = categoryFilter === "all" || conv.category === categoryFilter;

      return matchesSearch && matchesStatus && matchesSentiment && matchesChannel && matchesCategory;
    });
  }, [conversations, searchQuery, statusFilter, sentimentFilter, channelFilter, categoryFilter]);

  const sortedConversations = useMemo(() => {
    return [...filteredConversations].sort((a: any, b: any) => {
      // Priority 1: Very New (Last 5 minutes)
      const isAVeryNew = (currentTime - a.lastMessageAt) < 300000;
      const isBVeryNew = (currentTime - b.lastMessageAt) < 300000;
      if (isAVeryNew && !isBVeryNew) return -1;
      if (!isAVeryNew && isBVeryNew) return 1;

      // Priority 2: Fraud (High priority)
      const aFraud = a.category === 'احتيال' || a.metadata?.is_fraud;
      const bFraud = b.category === 'احتيال' || b.metadata?.is_fraud;
      if (aFraud && !bFraud) return -1;
      if (!aFraud && bFraud) return 1;

      // Priority 3: Negative Sentiment
      if (a.sentiment === 'negative' && b.sentiment !== 'negative') return -1;
      if (a.sentiment !== 'negative' && b.sentiment === 'negative') return 1;

      // Priority 4: Companies
      const aCompany = a.metadata?.is_company || a.category === 'شركات';
      const bCompany = b.metadata?.is_company || b.category === 'شركات';
      if (aCompany && !bCompany) return -1;
      if (!aCompany && bCompany) return 1;

      // Priority 5: Time (Newest first)
      return b.lastMessageAt - a.lastMessageAt;
    });
  }, [filteredConversations, currentTime]);

  const stats = useMemo(() => ({
    total: conversations.length,
    active: conversations.filter((c) => c.status === "active").length,
    pending: conversations.filter((c) => c.status === "pending").length,
    resolved: conversations.filter((c) => c.status === "resolved").length,
  }), [conversations]);

  const handleViewConversation = (conv: Conversation) => {
    setSelectedConversation(conv);
    setEvaluationResult(null); // Clear previous evaluation
    setSuggestedReplies([]); // Clear previous suggestions
    setIsViewDialogOpen(true);
    // Mark as read
    setConversations(prev =>
      prev.map(c => c.id === conv.id ? { ...c, unreadCount: 0 } : c)
    );
    // Fetch suggestions for the selected conversation
    fetchSuggestedReplies(conv);
  };

  const handleSendReply = async () => {
    if (!replyMessage.trim() || !selectedConversation) return;

    const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
    console.log("[DEBUG] Sending reply to:", selectedConversation.id, "at", API_URL);
    console.log("[DEBUG] Message:", replyMessage);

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

      const convRow = convData as any;
      if (!convRow?.customer_phone) {
        throw new Error("رقم الهاتف غير موجود لهذه المحادثة");
      }

      const { data: { session } } = await supabase.auth.getSession();
      console.log("[DEBUG] Session Token:", !!session?.access_token);

      const response = await fetch(`${API_URL}/api/whatsapp/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`
        },
        body: JSON.stringify({
          to: convRow.customer_phone,
          message: replyMessage,
          conversationId: selectedConversation.id,
          senderName: currentUserName
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error("[DEBUG] Backend Error:", errorData, "Status:", response.status);
        throw new Error(errorData.error || "فشل إرسال الرسالة عبر البوابة");
      }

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
              lastMessageAt: new Date().getTime(),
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
      console.error("Reply Error:", error);
      toast.error(`حدث خطأ: ${error.message}`);
    }
  };

  const handleEvaluate = async () => {
    if (!selectedConversation) return;
    setIsEvaluating(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
      const response = await fetch(`${API_URL}/api/evaluate-conversation`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`
        },
        body: JSON.stringify({
          conversations: [selectedConversation],
          employee_name: selectedConversation.assignedTo
        })
      });

      if (!response.ok) throw new Error("فشل التقييم من الغادم");
      const data = await response.json();
      setEvaluationResult(data.evaluation);
      toast.success("تم التلخيص والتقييم بنجاح!");
    } catch (error: any) {
      console.error(error);
      toast.error(`حدث خطأ: ${error.message}`);
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleAssignAgent = (conv: Conversation) => {
    setSelectedConversation(conv);
    setSelectedAgent(conv.assignedTo);
    setIsAssignDialogOpen(true);
  };

  const handleConfirmAssign = async () => {
    if (!selectedAgent || !selectedConversation) return;
    try {
      // البحث عن user_id من الاسم في profiles
      const { data: profileData } = await supabase
        .from('profiles' as any)
        .select('user_id')
        .eq('full_name', selectedAgent)
        .single();

      const profileRow = profileData as any;
      if (profileRow?.user_id) {
        await supabase
          .from('conversations' as any)
          .update({ user_id: profileRow.user_id })
          .eq('id', selectedConversation.id);
      }

      setConversations(prev =>
        prev.map(c =>
          c.id === selectedConversation.id
            ? { ...c, assignedTo: selectedAgent }
            : c
        )
      );
      setIsAssignDialogOpen(false);
      toast.success(`تم تعيين المحادثة إلى ${selectedAgent}`);
    } catch (err: any) {
      toast.error(err.message || "فشل تعيين الموظف");
    }
  };

  const handleArchive = async (conv: Conversation) => {
    try {
      await supabase
        .from('conversations' as any)
        .update({ status: 'archived' })
        .eq('id', conv.id);
      setConversations(prev => prev.filter(c => c.id !== conv.id));
      toast.success("تم أرشفة المحادثة");
    } catch (err: any) {
      toast.error(err.message || "فشل الأرشفة");
    }
  };

  const handleMarkPriority = async (conv: Conversation) => {
    try {
      await supabase
        .from('conversations' as any)
        .update({ status: 'open' })
        .eq('id', conv.id);
      setConversations(prev =>
        prev.map(c =>
          c.id === conv.id ? { ...c, status: "active" as const } : c
        )
      );
      toast.success("تم تحديد المحادثة كأولوية");
    } catch (err: any) {
      toast.error(err.message || "فشل تحديد الأولوية");
    }
  };

  const handleMarkResolved = async (conv: Conversation) => {
    try {
      await supabase
        .from('conversations' as any)
        .update({ status: 'resolved' })
        .eq('id', conv.id);
      setConversations(prev =>
        prev.map(c =>
          c.id === conv.id ? { ...c, status: "resolved" as const } : c
        )
      );
      toast.success("تم تحديد المحادثة كمحلولة ✅");
    } catch (err: any) {
      toast.error(err.message || "فشل التحديث");
    }
  };

  const ALL_CATEGORIES = [
    "مشاكل التطبيق",
    "تأخر التحويلات",
    "استفسارات الرصيد",
    "إعادة تعيين كلمة المرور",
    "مشاكل البطاقة",
    "رسوم غير متوقعة",
    "تحديث البيانات",
    "ATM",
    "خدمات إلكترونية",
    "طلبات",
    "شكاوى",
    "احتيال",
    "استفسارات عامة",
  ];

  const handleChangeCategory = async (conv: Conversation, category: string) => {
    try {
      await supabase
        .from('conversations' as any)
        .update({ category })
        .eq('id', conv.id);
      setConversations(prev =>
        prev.map(c => c.id === conv.id ? { ...c, category } : c)
      );
      toast.success(`تم تصنيف المحادثة: ${category}`);
    } catch (err: any) {
      toast.error(err.message || "فشل تغيير التصنيف");
    }
  };

  const handleExport = () => {
    // تصدير CSV بدل JSON
    const headers = ["المعرّف", "العميل", "الرسالة الأخيرة", "الحالة", "المشاعر", "القناة", "الموظف المعيّن"];
    const rows = sortedConversations.map(c => [
      c.id, c.customerName, c.lastMessage, c.status, c.sentiment, c.channel, c.assignedTo
    ]);
    const csvContent = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `conversations_${new Date().toLocaleDateString('ar')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("تم تصدير المحادثات بصيغة CSV");
  };

  const handleRefresh = () => {
    fetchConversations();
    toast.success("جاري تحديث المحادثات...");
  };

  const clearFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setSentimentFilter("all");
    setChannelFilter("all");
  };

  return (
    <div className="space-y-6">
      {/* Header section with refined typography */}
      <div className="flex flex-col gap-2 mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-primary/10 text-primary animate-pulse-ring">
            <MessageSquare className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground">إدارة المحادثات</h1>
            <p className="text-muted-foreground font-medium">متابعة وتحليل تفاعل العملاء عبر القنوات المختلفة لحظياً</p>
          </div>
        </div>
      </div>

      {/* Modernized Stats Cards with Radiance */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
        {[
          { label: "إجمالي المحادثات", value: stats.total, icon: MessageSquare, color: "primary", gradient: "gradient-primary" },
          { label: "محادثات نشطة", value: stats.active, icon: CircleDot, color: "sky", gradient: "bg-sky-500" },
          { label: "قيد الانتظار", value: stats.pending, icon: Clock, color: "amber", gradient: "gradient-warning" },
          { label: "تم الحل بنجاح", value: stats.resolved, icon: CheckCircle, color: "positive", gradient: "gradient-positive" }
        ].map((stat, i) => (
          <Card key={i} className={`overflow-hidden transition-all duration-300 hover:shadow-elevated hover:-translate-y-1 group border-none shadow-card`}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-muted-foreground mb-1">{stat.label}</p>
                  <p className="text-3xl font-black">{stat.value}</p>
                </div>
                <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${stat.gradient} text-white shadow-lg shadow-${stat.color}-500/20 group-hover:scale-110 transition-transform`}>
                  <stat.icon className="h-6 w-6" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Glassmorphic Search & Filters Row */}
      <div className="glass rounded-2xl p-4 mb-8 sticky top-4 z-10 shadow-elevated border-primary/10">
        <div className="flex flex-col gap-4 md:flex-row md:items-center">
          {/* Refined Search with Icon Animation */}
          <div className="relative flex-1 group">
            <Search className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" />
            <Input
              placeholder="البحث بالاسم، الرسالة، أو الموظف المسؤول..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pr-12 pl-10 h-12 rounded-xl border-border/50 bg-background/50 focus:ring-primary/20 transition-all text-base"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-destructive transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>

          {/* Styled Selects */}
          <div className="flex flex-wrap items-center gap-3">
            {[
              {
                value: statusFilter, onChange: setStatusFilter, placeholder: "الحالة", options: [
                  { val: "all", label: "جميع الحالات" },
                  { val: "active", label: "نشط الآن" },
                  { val: "pending", label: "قيد الانتظار" },
                  { val: "resolved", label: "تم الحل" }
                ]
              },
              {
                value: sentimentFilter, onChange: setSentimentFilter, placeholder: "المشاعر", options: [
                  { val: "all", label: "جميع المشاعر" },
                  { val: "positive", label: "إيجابي" },
                  { val: "neutral", label: "محايد" },
                  { val: "negative", label: "سلبي" }
                ]
              },
              {
                value: categoryFilter, onChange: setCategoryFilter, placeholder: "الفئة", options: [
                  { val: "all", label: "جميع الفئات" },
                  // --- قائمة المشاكل الشائعة ---
                  { val: "مشاكل التطبيق", label: "مشاكل التطبيق" },
                  { val: "تأخر التحويلات", label: "تأخر التحويلات" },
                  { val: "استفسارات الرصيد", label: "استفسارات الرصيد" },
                  { val: "إعادة تعيين كلمة المرور", label: "إعادة تعيين كلمة المرور" },
                  { val: "مشاكل البطاقة", label: "مشاكل البطاقة" },
                  { val: "رسوم غير متوقعة", label: "رسوم غير متوقعة" },
                  { val: "تحديث البيانات", label: "تحديث البيانات" },
                  // --- التصنيفات الأصلية ---
                  { val: "ATM", label: "ATM" },
                  { val: "خدمات إلكترونية", label: "خدمات إلكترونية" },
                  { val: "طلبات", label: "طلبات" },
                  { val: "شكاوى", label: "شكاوى" },
                  { val: "احتيال", label: "احتيال" },
                  { val: "استفسارات عامة", label: "استفسارات عامة" }
                ]
              }
            ].map((filter, i) => (
              <Select key={i} value={filter.value} onValueChange={filter.onChange}>
                <SelectTrigger className="w-[150px] h-12 rounded-xl border-border/50 bg-background/50">
                  <SelectValue placeholder={filter.placeholder} />
                </SelectTrigger>
                <SelectContent className="bg-popover backdrop-blur-xl border-border/50">
                  {filter.options.map(opt => (
                    <SelectItem key={opt.val} value={opt.val}>{opt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ))}

            <Button
              variant="outline"
              onClick={handleRefresh}
              className="h-12 w-12 p-0 rounded-xl bg-background/50 hover:bg-primary/10 hover:text-primary transition-all"
            >
              <RefreshCw className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`} />
            </Button>

            <Button
              onClick={handleExport}
              className="h-12 gap-2 rounded-xl px-4 font-bold shadow-lg shadow-primary/20"
            >
              <Download className="h-5 w-5" />
              تصدير
            </Button>
          </div>
        </div>
      </div>

      {/* Enhanced Conversations List Layout */}
      <div className="mb-10 min-h-[400px]">
        <div className="flex items-center justify-between mb-4 px-2">
          <h2 className="text-xl font-bold flex items-center gap-2">
            المحادثات المذكورة
            <Badge variant="secondary" className="rounded-full px-3">{sortedConversations.length}</Badge>
          </h2>
          {searchQuery && (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="text-primary font-bold">
              إعادة تعيين البحث
            </Button>
          )}
        </div>

        <ScrollArea className="h-[calc(100vh-420px)] pr-4 -mr-4">
          <div className="grid gap-3">
            {loading ? (
              <div className="flex h-60 items-center justify-center">
                <RefreshCw className="h-8 w-8 animate-spin text-primary opacity-50" />
              </div>
            ) : sortedConversations.length === 0 ? (
              <Card className="border-dashed border-2 bg-muted/20">
                <CardContent className="flex h-60 flex-col items-center justify-center gap-4 text-center">
                  <div className="p-4 rounded-full bg-muted/50">
                    <MessageSquare className="h-12 w-12 text-muted-foreground/50" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold">لا توجد محادثات تتطابق مع الفلاتر</h3>
                    <p className="text-muted-foreground">جرب تغيير معايير البحث أو تحديث الصفحة</p>
                  </div>
                  <Button onClick={clearFilters} variant="outline" className="rounded-xl">إظهار كافة المحادثات</Button>
                </CardContent>
              </Card>
            ) : (
              sortedConversations.map((conv, idx) => (
                <div
                  key={conv.id}
                  onClick={() => handleViewConversation(conv)}
                  className={`group relative flex cursor-pointer items-center gap-4 p-5 rounded-2xl border border-border/40 bg-card/40 hover:bg-background hover:border-primary/30 transition-all duration-300 hover:shadow-elevated animate-slide-up hover-lift`}
                  style={{ animationDelay: `${Math.min(idx * 50, 500)}ms` }}
                >
                  {/* Visual Indicator Layer */}
                  <div className={`absolute right-0 top-0 bottom-0 w-1 rounded-r-2xl ${conv.sentiment === 'negative' ? 'bg-negative' : conv.status === 'active' ? 'bg-primary' : 'bg-transparent'}`} />

                  {/* Avatar Section with Status Ring */}
                  <div className="relative">
                    <div className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-muted transition-transform group-hover:scale-105 ${conv.unreadCount > 0 ? 'pulse-ring' : ''}`}>
                      <User className="h-7 w-7 text-muted-foreground" />
                    </div>
                    {conv.unreadCount > 0 && (
                      <span className="absolute -left-1 -top-1 flex h-6 w-6 items-center justify-center rounded-lg bg-destructive text-[10px] font-black text-white shadow-lg border-2 border-background">
                        {conv.unreadCount}
                      </span>
                    )}
                    <div className="absolute left-[-4px] bottom-[-4px] bg-background p-1 rounded-lg border border-border">
                      <ChannelIcon channel={conv.channel} size="sm" />
                    </div>
                  </div>

                  {/* Deep Content Layout */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-bold tracking-tight truncate max-w-[200px]">{conv.customerName}</span>

                        {/* Status Badges Row */}
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {(currentTime - conv.lastMessageAt) < 300000 && (
                            <Badge className="h-5 px-2 bg-blue-500 text-[10px] font-bold border-none shadow-sm shadow-blue-500/20">جديد</Badge>
                          )}
                          {(conv.category === 'احتيال' || conv.metadata?.is_fraud) && (
                            <Badge className="h-5 px-2 bg-red-600 text-[10px] font-bold border-none shadow-sm shadow-red-500/20">احتيال</Badge>
                          )}
                          {conv.category && (
                            <Badge variant="outline" className="h-5 px-2 text-[10px] font-bold bg-primary/5 border-primary/20 text-primary">
                              {conv.category}
                            </Badge>
                          )}
                        </div>
                      </div>
                      <span className="text-xs font-bold text-muted-foreground bg-muted/50 px-2 py-1 rounded-lg">{conv.time}</span>
                    </div>

                    <p className="line-clamp-1 text-sm text-foreground/80 font-medium mb-2">
                      {conv.lastMessage || "بدء محادثة جديدة..."}
                    </p>

                    <div className="flex items-center gap-4 text-xs font-bold text-muted-foreground/70">
                      <div className="flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-full bg-primary/40" />
                        <span>{conv.assignedTo}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] ${statusColors[conv.status]}`}>
                          {conv.status === 'active' ? 'نشط' : conv.status === 'resolved' ? 'تم الحل' : 'قيد الانتظار'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Sentiment & Quick Actions */}
                  <div className="flex flex-col items-end gap-3 px-4 border-r border-border/30">
                    <SentimentBadge sentiment={conv.sentiment} />

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-muted" onClick={(e) => e.stopPropagation()}>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-52 rounded-xl backdrop-blur-xl">
                        <DropdownMenuItem className="gap-2 cursor-pointer font-bold" onClick={(e) => { e.stopPropagation(); handleViewConversation(conv); }}>
                          <Eye className="h-4 w-4" />
                          عرض التفاصيل
                        </DropdownMenuItem>
                        <DropdownMenuItem className="gap-2 cursor-pointer font-bold" onClick={(e) => { e.stopPropagation(); handleAssignAgent(conv); }}>
                          <Users className="h-4 w-4" />
                          تعيين مسؤول
                        </DropdownMenuItem>
                        <DropdownMenuItem className="gap-2 cursor-pointer font-bold" onClick={(e) => { e.stopPropagation(); handleMarkPriority(conv); }}>
                          <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                          تحديد كأولوية
                        </DropdownMenuItem>

                        {/* Category submenu */}
                        <DropdownMenuSeparator />
                        <div className="px-2 py-1">
                          <p className="text-xs text-muted-foreground font-bold mb-2">🏷️ تغيير التصنيف</p>
                          <div className="grid grid-cols-1 gap-0.5 max-h-40 overflow-y-auto">
                            {ALL_CATEGORIES.map(cat => (
                              <button
                                key={cat}
                                className={`text-right text-xs px-2 py-1.5 rounded-md hover:bg-primary/10 hover:text-primary transition-colors font-medium w-full ${conv.category === cat ? 'bg-primary/10 text-primary font-bold' : 'text-foreground/80'
                                  }`}
                                onClick={(e) => { e.stopPropagation(); handleChangeCategory(conv, cat); }}
                              >
                                {conv.category === cat ? '✓ ' : ''}{cat}
                              </button>
                            ))}
                          </div>
                        </div>

                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="gap-2 cursor-pointer font-bold text-positive" onClick={(e) => { e.stopPropagation(); handleMarkResolved(conv); }}>
                          <CheckCircle className="h-4 w-4" />
                          تم الحل
                        </DropdownMenuItem>
                        <DropdownMenuItem className="gap-2 cursor-pointer font-bold text-destructive" onClick={(e) => { e.stopPropagation(); handleArchive(conv); }}>
                          <Archive className="h-4 w-4" />
                          أرشفة
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </div>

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
                    {(msg.mediaType === 'image' || msg.mediaUrl) && (
                      <div className="mb-2">
                        <img
                          src={msg.mediaUrl || `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/media/${msg.mediaId}?access_token=${sessionToken}`}
                          alt="صورة من العميل"
                          className="rounded-md max-w-full h-auto cursor-pointer hover:opacity-90 transition-opacity"
                          onClick={() => window.open(msg.mediaUrl || `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/media/${msg.mediaId}?access_token=${sessionToken}`, '_blank')}
                        />
                      </div>
                    )}
                    {(msg.mediaType === 'audio' || (msg.mediaUrl && (msg.mediaUrl.includes('audio') || msg.mediaUrl.match(/\.(ogg|mp3|wav|m4a|bin)/)))) && (
                      <div className="mb-2 min-w-[280px] space-y-2">
                        <div className="bg-secondary/30 p-2 rounded-lg border border-border/50">
                          <audio
                            key={`${msg.id}-${msg.mediaUrl ? 'ready' : 'pending'}`}
                            controls
                            className="w-full h-10"
                            preload="metadata"
                          >
                            {msg.mediaUrl && (
                              <>
                                <source src={msg.mediaUrl} type="audio/ogg" />
                                <source src={msg.mediaUrl} type="audio/mpeg" />
                              </>
                            )}
                            <source src={`${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/media/${msg.mediaId}?access_token=${sessionToken}`} type="audio/ogg" />
                            متصفحك لا يدعم تشغيل الصوت.
                          </audio>
                        </div>
                        {msg.transcription && (
                          <div className="bg-primary/5 p-3 rounded-md border-r-4 border-primary text-sm italic text-muted-foreground animate-in fade-in slide-in-from-right-1">
                            <p className="font-semibold text-xs mb-1 not-italic text-primary opacity-70">تحويل الصوت لنص:</p>
                            "{msg.transcription}"
                          </div>
                        )}
                      </div>
                    )}
                    {/* Show content only if it's not a simple media label or if there's no media */}
                    {!((msg.mediaType === 'image' || msg.mediaType === 'audio') &&
                      (msg.content === '[صورة]' || msg.content === '[رسالة صوتية]' || !msg.content.trim())
                    ) && (
                        <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                      )}
                    <p className={`mt-1 text-xs ${msg.sender === "agent" ? "text-primary-foreground/70" : "text-muted-foreground"
                      }`}>
                      {msg.time}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>

          {evaluationResult && (
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 space-y-2 max-h-[150px] overflow-y-auto">
              <div className="flex justify-between items-center mb-2">
                <h4 className="font-bold flex items-center gap-2 text-primary">
                  <Sparkles className="h-4 w-4" /> ملخص وتقييم المحادثة الآلي
                </h4>
                <div className="text-sm font-bold bg-primary text-primary-foreground px-2 py-1 rounded">
                  التقييم: {evaluationResult.overall_score}/10
                </div>
              </div>
              <p className="text-sm text-foreground/90"><strong>الملخص:</strong> {evaluationResult.summary}</p>
              {evaluationResult.strengths && evaluationResult.strengths.length > 0 && (
                <p className="text-xs text-green-600 dark:text-green-400"><strong>نقاط القوة:</strong> {evaluationResult.strengths.join('، ')}</p>
              )}
              {evaluationResult.improvements && evaluationResult.improvements.length > 0 && (
                <p className="text-xs text-destructive"><strong>للتحسين:</strong> {evaluationResult.improvements.join('، ')}</p>
              )}
            </div>
          )}

          {/* Reply Input */}
          {/* AI Suggested Replies */}
          {suggestedReplies.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-3 animate-in fade-in slide-in-from-bottom-2">
              <span className="text-xs text-muted-foreground w-full mb-1 flex items-center gap-1">
                <Sparkles className="h-3 w-3 text-amber-500" /> ردود مقترحة:
              </span>
              {suggestedReplies.map((suggestion, idx) => (
                <button
                  key={idx}
                  onClick={() => setReplyMessage(suggestion)}
                  className="text-xs bg-amber-50 text-amber-700 border border-amber-200 px-3 py-1.5 rounded-full hover:bg-amber-100 transition-colors duration-200"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}

          <div className="flex gap-2">
            <Input
              placeholder="اكتب ردك هنا..."
              value={replyMessage}
              onChange={(e) => setReplyMessage(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendReply()}
              className="flex-1"
            />
            <Button onClick={handleSendReply} size="icon">
              <Send className="h-4 w-4" />
            </Button>
          </div>

          <DialogFooter className="gap-2 sm:justify-between items-center w-full">
            <Button
              variant="secondary"
              onClick={handleEvaluate}
              disabled={isEvaluating}
              className="gap-2 h-9"
            >
              {isEvaluating ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 text-yellow-500" />}
              {isEvaluating ? "جاري التقييم..." : "تقييم وتلخيص"}
            </Button>

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setIsViewDialogOpen(false)}>
                إغلاق
              </Button>
              <Button onClick={handleSendReply} disabled={!replyMessage.trim()} className="gap-2">
                <Send className="h-4 w-4" />
                إرسال الرد
              </Button>
            </div>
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
