import { useState, useMemo, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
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

  FileBox,
  MoreHorizontal,
  Star,
  Maximize2,
  Minimize2,
  ChevronDown,
  Bot,
  Tag,
  Check,
  ThumbsUp,
  ThumbsDown,
  Plus,
  Trash2,
  Save,
  Pencil,
  Mic,
  Square,
  LayoutList,
  Rows3,
  ListFilter,
  LayoutGrid,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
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
import { Switch } from "@/components/ui/switch";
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
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";

interface Message {
  id: string;
  sender: "customer" | "agent";
  senderName?: string;
  content: string;
  time: string;
  mediaType?: string;
  mediaId?: string;
  mediaUrl?: string;
  transcription?: string;
}

const BOT_SENDER_NAME = "🤖 المساعد الآلي";
const isBotMessage = (m: Message) => m.sender === "agent" && m.senderName === BOT_SENDER_NAME;

interface Conversation {
  id: string;
  customerName: string;
  customerPhone?: string;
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
  botEnabled?: boolean;
  botEscalated?: boolean;
  lastMessageAt: number;
  userId?: string | null;
  agentRating?: number | null;
  agentRatingComment?: string | null;
  agentRatedBy?: string | null;
  aiRating?: number | null;
  aiRatingReason?: string | null;
}

// Conversations are loaded from Supabase dynamically


const statusLabels: Record<string, string> = {
  active: "Active",
  pending: "Pending",
  resolved: "Resolved",
};

const statusColors: Record<string, string> = {
  active: "bg-primary text-primary-foreground",
  pending: "bg-secondary text-secondary-foreground",
  resolved: "bg-muted text-muted-foreground",
};

// إزالة رمز التحكم TRANSFER لو تسرّب لنص رسالة قديمة مخزّنة (رمز تصعيد داخلي لا يُعرض للعميل)
const sanitizeMessage = (text?: string) =>
  (text || "").replace(/\bTRANSFER\b/g, "").replace(/\s{2,}/g, " ").trim();

// وقت نسبي مختصر بالعربي: «الآن»، «منذ 5 د»، «منذ ساعتين»، «منذ 3 أيام»
const relativeTime = (ts: number | undefined, now: number, t: TFunction) => {
  if (!ts) return "";
  const diff = Math.max(0, now - ts);
  const min = Math.floor(diff / 60000);
  if (min < 1) return t("conv.time.now");
  if (min < 60) return t("conv.time.minAgo", { count: min });
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return hrs === 1 ? t("conv.time.hourAgo") : hrs === 2 ? t("conv.time.twoHoursAgo") : t("conv.time.hoursAgo", { count: hrs });
  const days = Math.floor(hrs / 24);
  if (days < 30) return days === 1 ? t("conv.time.dayAgo") : days === 2 ? t("conv.time.twoDaysAgo") : t("conv.time.daysAgo", { count: days });
  const months = Math.floor(days / 30);
  return months === 1 ? t("conv.time.monthAgo") : t("conv.time.monthsAgo", { count: months });
};

interface ConversationsPageProps {
  openConversationId?: string | null;
  onConversationOpened?: () => void;
}

export function ConversationsPage({ openConversationId, onConversationOpened }: ConversationsPageProps = {}) {
  const { t } = useTranslation();
  const { user, role } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [profilesMap, setProfilesMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sentimentFilter, setSentimentFilter] = useState<string>("all");
  const [channelFilter, setChannelFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  // نمط العرض: مريح (بطاقات كبيرة) أو مضغوط (سطر واحد) أو شبكي (3 بجانب بعض) — يُحفظ في المتصفح
  const [viewMode, setViewMode] = useState<'comfortable' | 'compact' | 'grid'>(
    () => {
      if (typeof window === 'undefined') return 'comfortable';
      const saved = localStorage.getItem('conv_view_mode');
      return saved === 'compact' || saved === 'grid' ? saved : 'comfortable';
    }
  );
  useEffect(() => {
    try { localStorage.setItem('conv_view_mode', viewMode); } catch { /* ignore */ }
  }, [viewMode]);

  // تجميع المحادثات حسب الأولوية إلى أقسام قابلة للطي
  const [groupByPriority, setGroupByPriority] = useState(true);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const handleRealtimeMessageRef = useRef<any>(null);
  const handleRealtimeConversationUpdateRef = useRef<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  // Dialog states
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [isChatFullscreen, setIsChatFullscreen] = useState(false);
  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);
  const [replyMessage, setReplyMessage] = useState("");
  const [selectedAgent, setSelectedAgent] = useState("");

  // إملاء صوتي للموظف: تسجيل صوت → تفريغ لنص في صندوق الرد
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const [currentUserName, setCurrentUserName] = useState("Bank Representative");
  const [teamMembers, setTeamMembers] = useState<string[]>([]);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluationResult, setEvaluationResult] = useState<any>(null);
  const [botVotes, setBotVotes] = useState<Record<string, 'up' | 'down'>>({});

  // تقييم الموظف/المشرف لمحادثة مغلقة — نموذج محلي يُعاد تهيئته كلما تغيّرت المحادثة المفتوحة
  const [agentRatingDraft, setAgentRatingDraft] = useState<{ score: number; comment: string }>({ score: 0, comment: "" });
  const [isSubmittingAgentRating, setIsSubmittingAgentRating] = useState(false);
  useEffect(() => {
    if (selectedConversation) {
      setAgentRatingDraft({
        score: selectedConversation.agentRating || 0,
        comment: selectedConversation.agentRatingComment || ""
      });
    }
  }, [selectedConversation?.id]);

  // ملف العميل الموحّد (Customer 360)
  interface CustomerHistory {
    totalConversations: number;
    negativeCount: number;
    complaintsCount: number;
    csatAvg: number | null;
    csatCount: number;
    firstContact: string | null;
    isRepeatComplainer: boolean;
  }
  const [customerHistory, setCustomerHistory] = useState<CustomerHistory | null>(null);

  // قوالب الردود الجاهزة
  interface CannedTemplate { id: string; title: string; text: string }
  const [cannedTemplates, setCannedTemplates] = useState<CannedTemplate[]>([]);
  const [isTemplatesDialogOpen, setIsTemplatesDialogOpen] = useState(false);
  const [editTemplates, setEditTemplates] = useState<CannedTemplate[]>([]);
  const [savingTemplates, setSavingTemplates] = useState(false);
  const [suggestedReplies, setSuggestedReplies] = useState<string[]>([]);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [sessionToken, setSessionToken] = useState<string>("");
  const [currentTime, setCurrentTime] = useState(Date.now());
  const [isAutoReplyEnabled, setIsAutoReplyEnabled] = useState(false);
  const [isUpdatingSetting, setIsUpdatingSetting] = useState(false);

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
    // Wait until auth is resolved before fetching (role determines the filter)
    if (role === null) return;

    fetchConversations(true);
    fetchTeamMembers();
    fetchCurrentUser();

    // Subscribe to realtime — updates only when something actually changes
    const channel = supabase
      .channel('conversations-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'conversations' }, () => {
        fetchConversations(false);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'conversation_messages' }, (payload) => {
        if (payload.eventType !== 'DELETE' && handleRealtimeMessageRef.current) {
          handleRealtimeMessageRef.current(payload.new);
        }
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'conversations' }, (payload) => {
        if (handleRealtimeConversationUpdateRef.current) {
          handleRealtimeConversationUpdateRef.current(payload.new);
        }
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

    // Fallback Background Polling since Realtime events are not enabled for all tables on the remote database
    const pollInterval = setInterval(() => {
      fetchConversations(false);
    }, 5000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(pollInterval);
    };
  }, [role]);

  // ⚡ Targeted refresh: only polls when the dialog is open — very lightweight
  useEffect(() => {
    if (!isViewDialogOpen || !selectedConversation) return;

    const convId = selectedConversation.id;

    const poll = setInterval(async () => {
      const [{ data }, { data: convData }] = await Promise.all([
        supabase
          .from('conversation_messages' as any)
          .select('id, content, sender_type, sender_name, sent_at, media_type, media_id, media_url, transcription')
          .eq('conversation_id', convId)
          .order('sent_at', { ascending: true }),
        supabase
          .from('conversations' as any)
          .select('sentiment')
          .eq('id', convId)
          .single(),
      ]);

      if (!data) return;

      const freshSentiment = convData ? (convData as any).sentiment?.toLowerCase() : null;

      setSelectedConversation(prev => {
        if (!prev || prev.id !== convId) return prev;

        const messagesChanged = (data as any[]).length !== prev.messages.length;
        const sentimentChanged = freshSentiment && freshSentiment !== prev.sentiment;

        if (!messagesChanged && !sentimentChanged) return prev;

        const messages: Message[] = (data as any[]).map((m: any) => ({
          id: m.id,
          sender: m.sender_type === 'customer' ? 'customer' : 'agent',
          senderName: m.sender_name,
          content: m.content,
          mediaType: m.media_type,
          mediaId: m.media_id,
          mediaUrl: m.media_url,
          transcription: m.transcription,
          time: m.sent_at && !isNaN(new Date(m.sent_at).getTime())
            ? new Date(m.sent_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
            : "Unknown"
        }));

        const updatedSentiment = freshSentiment || prev.sentiment;

        setConversations(prevConvs => prevConvs.map(c =>
          c.id === convId
            ? { ...c, messages, sentiment: updatedSentiment, lastMessage: messages[messages.length - 1]?.content || c.lastMessage, lastMessageAt: Date.now() }
            : c
        ));

        return { ...prev, messages, sentiment: updatedSentiment };
      });
    }, 3000);

    return () => clearInterval(poll);
  }, [isViewDialogOpen, selectedConversation?.id]);

  const handleRealtimeMessage = (newMsg: any) => {
    const formattedMsg: Message = {
      id: newMsg.id,
      sender: newMsg.sender_type === 'customer' ? 'customer' : 'agent',
      senderName: newMsg.sender_name,
      content: newMsg.content,
      mediaType: newMsg.media_type,
      mediaId: newMsg.media_id,
      mediaUrl: newMsg.media_url,
      transcription: newMsg.transcription,
      time: newMsg.sent_at && !isNaN(new Date(newMsg.sent_at).getTime())
        ? new Date(newMsg.sent_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
        : new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    };

    setConversations(prev => prev.map(conv => {
      if (conv.id === newMsg.conversation_id) {
        // Check if message already exists by UUID
        const isExistingRealMessage = conv.messages.some(m => m.id === newMsg.id);

        let updatedMessages;
        if (isExistingRealMessage) {
          updatedMessages = conv.messages.map(m => m.id === newMsg.id ? { ...m, ...formattedMsg } : m);
        } else {
          // Check for temp message duplicate (starts with 'm')
          const tempIndex = conv.messages.findIndex(m =>
            m.id.startsWith('m') &&
            m.content === newMsg.content &&
            m.sender === (newMsg.sender_type === 'customer' ? 'customer' : 'agent')
          );

          updatedMessages = [...conv.messages];
          if (tempIndex > -1) {
            updatedMessages[tempIndex] = formattedMsg;
          } else {
            updatedMessages.push(formattedMsg);
          }
        }

        return {
          ...conv,
          messages: updatedMessages,
          lastMessage: formattedMsg.content || conv.lastMessage,
          lastMessageAt: new Date(newMsg.sent_at || Date.now()).getTime()
        };
      }
      return conv;
    }));

    // Update selected conversation if it's the one receiving the message
    setSelectedConversation(prev => {
      if (prev && prev.id === newMsg.conversation_id) {
        const isExistingRealMessage = prev.messages.some(m => m.id === newMsg.id);

        let updatedMessages;
        let isNewInsert = false;
        if (isExistingRealMessage) {
          updatedMessages = prev.messages.map(m => m.id === newMsg.id ? { ...m, ...formattedMsg } : m);
        } else {
          const tempIndex = prev.messages.findIndex(m =>
            m.id.startsWith('m') &&
            m.content === newMsg.content &&
            m.sender === (newMsg.sender_type === 'customer' ? 'customer' : 'agent')
          );

          updatedMessages = [...prev.messages];
          if (tempIndex > -1) {
            updatedMessages[tempIndex] = formattedMsg;
          } else {
            updatedMessages.push(formattedMsg);
            isNewInsert = true;
          }
        }

        const updated = {
          ...prev,
          messages: updatedMessages
        };

        // Auto-fetch suggestions if message is from customer and it's a new insert
        if (formattedMsg.sender === 'customer' && isNewInsert) {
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
          assignedTo: profilesMap[updatedConv.user_id] || conv.assignedTo,
          category: updatedConv.category,
          metadata: updatedConv.metadata,
          lastMessageAt: new Date(updatedConv.updated_at || updatedConv.created_at || Date.now()).getTime(),
          agentRating: updatedConv.agent_rating ?? conv.agentRating ?? null,
          agentRatingComment: updatedConv.agent_rating_comment ?? conv.agentRatingComment ?? null,
          agentRatedBy: updatedConv.agent_rated_by ? (profilesMap[updatedConv.agent_rated_by] || conv.agentRatedBy) : conv.agentRatedBy,
          aiRating: updatedConv.ai_rating ?? conv.aiRating ?? null,
          aiRatingReason: updatedConv.ai_rating_reason ?? conv.aiRatingReason ?? null
        };
      }
      return conv;
    }));

    setSelectedConversation(prev => {
      if (prev && prev.id === updatedConv.id) {
        return {
          ...prev,
          status: updatedConv.status === 'open' ? 'active' : updatedConv.status === 'resolved' ? 'resolved' : 'pending',
          sentiment: updatedConv.sentiment ? updatedConv.sentiment.toLowerCase() : null,
          assignedTo: profilesMap[updatedConv.user_id] || prev.assignedTo,
          category: updatedConv.category,
          metadata: updatedConv.metadata,
          agentRating: updatedConv.agent_rating ?? prev.agentRating ?? null,
          agentRatingComment: updatedConv.agent_rating_comment ?? prev.agentRatingComment ?? null,
          agentRatedBy: updatedConv.agent_rated_by ? (profilesMap[updatedConv.agent_rated_by] || prev.agentRatedBy) : prev.agentRatedBy,
          aiRating: updatedConv.ai_rating ?? prev.aiRating ?? null,
          aiRatingReason: updatedConv.ai_rating_reason ?? prev.aiRatingReason ?? null
        };
      }
      return prev;
    });
  };

  // Keep refs up-to-date with the latest functions on every render
  useEffect(() => {
    handleRealtimeMessageRef.current = handleRealtimeMessage;
    handleRealtimeConversationUpdateRef.current = handleRealtimeConversationUpdate;
  });

  // Auto-scroll to bottom when dialog opens or messages update
  useEffect(() => {
    if (isViewDialogOpen && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isViewDialogOpen, selectedConversation?.messages?.length]);

  // إرسال التسجيل للسيرفر وتفريغه، ثم إضافة النص لصندوق الرد ليعدّله الموظف
  const transcribeBlob = async (blob: Blob) => {
    setIsTranscribing(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

      // نحوّل MIME type لصيغة Groq Whisper المدعومة (audio/webm بدون codec params)
      const rawMime = blob.type || 'audio/webm';
      const cleanMime = rawMime.split(';')[0].trim() || 'audio/webm';

      // نضيف timeout 30 ثانية حتى لا يتجمّد الزر إذا السيرفر بطيء
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000);

      let response: Response;
      try {
        response = await fetch(`${API_URL}/api/transcribe`, {
          method: 'POST',
          headers: {
            'Content-Type': cleanMime,
            'Authorization': `Bearer ${session?.access_token}`,
          },
          body: blob,
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timeoutId);
      }

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || `خطأ في التفريغ (${response.status})`);
      }
      const data = await response.json();
      const text = (data.text || '').trim();
      if (text) {
        // نضيف للنص الموجود بدل ما نمسحه (يسمح بالإملاء على دفعات)
        setReplyMessage(prev => (prev ? `${prev} ${text}` : text));
        toast.success(t('conv.toast.audioConverted'));
      } else {
        toast.error(t('conv.toast.transcribeFailed'));
      }
    } catch (error: any) {
      console.error('Transcription error:', error);
      if (error.name === 'AbortError') {
        toast.error('انتهت مهلة التفريغ — تأكد أن السيرفر شغّال وجرّب مجدداً');
      } else if (error.message?.includes('Failed to fetch') || error.message?.includes('fetch')) {
        toast.error('تعذّر الاتصال بالسيرفر — تأكد أن السيرفر شغّال على port 5000');
      } else {
        toast.error(error.message || t('conv.toast.transcribeError'));
      }
    } finally {
      setIsTranscribing(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => { if (e.data.size > 0) audioChunksRef.current.push(e.data); };
      recorder.onstop = () => {
        stream.getTracks().forEach(t => t.stop()); // إطفاء المايك
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size > 0) transcribeBlob(blob);
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
    } catch (error) {
      console.error('Mic access error:', error);
      toast.error(t('conv.toast.micFailed'));
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const toggleRecording = () => {
    if (isRecording) stopRecording();
    else startRecording();
  };

  const fetchSuggestedReplies = async (conv: Conversation) => {
    setIsSuggesting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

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
      .select('user_id, full_name')
      .order('full_name');
    if (data) {
      setTeamMembers((data as any[]).map(p => p.full_name).filter(Boolean));
      const tempMap: Record<string, string> = {};
      (data as any[]).forEach(p => {
        if (p.user_id && p.full_name) {
          tempMap[p.user_id] = p.full_name;
        }
      });
      setProfilesMap(prev => ({ ...prev, ...tempMap }));
    }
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

  useEffect(() => {
    const fetchAutoReplySetting = async () => {
      try {
        const { data, error } = await (supabase as any)
          .from('system_settings')
          .select('value')
          .eq('key', 'auto_reply_settings')
          .maybeSingle();

        if (!error && data?.value?.enabled !== undefined) {
          setIsAutoReplyEnabled(Boolean(data.value.enabled));
          return;
        }

        if (sessionToken) {
          const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
          const response = await fetch(`${API_URL}/api/settings/auto-reply`, {
            headers: {
              'Authorization': `Bearer ${sessionToken}`
            }
          });
          if (response.ok) {
            const serverData = await response.json();
            setIsAutoReplyEnabled(Boolean(serverData.enabled));
          }
        }
      } catch (error) {
        console.error("Error fetching auto-reply setting:", error);
      }
    };

    fetchAutoReplySetting();
  }, [sessionToken]);

  const handleToggleAutoReply = async (checked: boolean) => {
    setIsUpdatingSetting(true);
    setIsAutoReplyEnabled(checked);

    try {
      let saved = false;

      // 1. الحفظ المباشر في Supabase (مضمون وسريع)
      try {
        const { error } = await (supabase as any)
          .from('system_settings')
          .upsert({
            key: 'auto_reply_settings',
            value: { enabled: checked },
            description: 'Auto Reply feature settings',
            updated_at: new Date().toISOString()
          }, { onConflict: 'key' });

        if (!error) saved = true;
      } catch (dbErr) {
        console.warn("Direct Supabase update failed, trying server API:", dbErr);
      }

      // 2. محاولة السيرفر في الخلفية
      if (sessionToken) {
        const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
        try {
          const response = await fetch(`${API_URL}/api/settings/auto-reply`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${sessionToken}`
            },
            body: JSON.stringify({ enabled: checked })
          });
          if (response.ok) saved = true;
        } catch {
          // تم حفظه في Supabase بنجاح
        }
      }

      if (!saved) {
        throw new Error("Failed to update setting");
      }

      toast.success(checked ? t("conv.toast.autoReplyOn") : t("conv.toast.autoReplyOff"));
    } catch (error: any) {
      console.error("Error updating auto-reply setting:", error);
      toast.error(t("conv.toast.autoReplyFailed"));
      setIsAutoReplyEnabled(!checked);
    } finally {
      setIsUpdatingSetting(false);
    }
  };

  const handleToggleBot = async (checked: boolean) => {
    if (!selectedConversation) return;
    // تحديث فوري للواجهة (optimistic update)
    setSelectedConversation({ ...selectedConversation, botEnabled: checked, botEscalated: checked ? false : selectedConversation.botEscalated });
    setConversations(prev => prev.map(c => c.id === selectedConversation.id ? { ...c, botEnabled: checked } : c));

    try {
      // نحاول عبر السيرفر أولاً (يحدّث الـ bot_escalated أيضاً)
      const { data: { session } } = await supabase.auth.getSession();
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);
      let usedServer = false;
      try {
        const response = await fetch(`${API_URL}/api/conversations/${selectedConversation.id}/bot`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session?.access_token}`
          },
          body: JSON.stringify({ enabled: checked }),
          signal: controller.signal,
        });
        clearTimeout(timeoutId);
        if (response.ok) usedServer = true;
      } catch {
        clearTimeout(timeoutId);
      }

      // إذا فشل السيرفر → نتصل بـ Supabase مباشرة كـ fallback
      if (!usedServer) {
        const update: Record<string, unknown> = { bot_enabled: checked };
        if (checked) update.bot_escalated = false;
        const { error } = await supabase
          .from('conversations' as any)
          .update(update)
          .eq('id', selectedConversation.id);
        if (error) throw error;
      }

      toast.success(checked ? t("conv.toast.botOn") : t("conv.toast.botOff"));
    } catch (error) {
      console.error('Bot toggle error:', error);
      toast.error(t("conv.toast.botFailed"));
      // نرجع الحالة للوضع السابق عند الخطأ الكامل
      setSelectedConversation(prev => prev ? { ...prev, botEnabled: !checked } : prev);
      setConversations(prev => prev.map(c => c.id === selectedConversation.id ? { ...c, botEnabled: !checked } : c));
    }
  };

  const fetchConversations = async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);

      let query = supabase
        .from('conversations' as any)
        .select('id, customer_name, customer_phone, channel, sentiment, status, category, metadata, user_id, created_at, bot_enabled, bot_escalated, agent_rating, agent_rating_comment, agent_rated_by, ai_rating, ai_rating_reason, conversation_messages(id, content, sender_type, sender_name, sent_at, media_type, media_id, media_url, transcription)')
        .order('created_at', { ascending: false })
        .limit(100);

      // Employees only see their own conversations
      if (role === 'employee' && user?.id) {
        query = query.eq('user_id', user.id);
      }

      const { data, error } = await query;

      const { data: profilesData } = await supabase
        .from('profiles' as any)
        .select('user_id, full_name');

      const profilesMap: Record<string, string> = {};
      if (profilesData) {
        (profilesData as any[]).forEach(p => {
          profilesMap[p.user_id] = p.full_name;
        });
      }
      setProfilesMap(profilesMap);

      if (error) throw error;

      if (data) {
        const mapped: Conversation[] = data.map((conv: any) => {
          const sortedMsgs = (conv.conversation_messages || [])
            .sort((a: any, b: any) => {
              const dateA = a.sent_at ? new Date(a.sent_at).getTime() : 0;
              const dateB = b.sent_at ? new Date(b.sent_at).getTime() : 0;
              return dateA - dateB;
            });

          const messages = sortedMsgs.map((m: any) => ({
            id: m.id,
            sender: m.sender_type === 'customer' ? 'customer' : 'agent',
            senderName: m.sender_name,
            content: m.content,
            mediaType: m.media_type,
            mediaId: m.media_id,
            mediaUrl: m.media_url,
            transcription: m.transcription,
            time: m.sent_at && !isNaN(new Date(m.sent_at).getTime())
              ? new Date(m.sent_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
              : t("conv.unknown")
          }));

          const lastMsg = messages.length > 0 ? messages[messages.length - 1].content : "";

          // Safe date parsing for conv.created_at
          let displayTime = t("conv.unknown");
          if (conv.created_at) {
            const date = new Date(conv.created_at);
            if (!isNaN(date.getTime())) {
              displayTime = date.toLocaleDateString('en-US');
            }
          }

          return {
            id: conv.id,
            customerName: conv.customer_name || conv.customer_phone || t("conv.unknownCustomer"),
            customerPhone: conv.customer_phone || "",
            customerEmail: "",
            lastMessage: lastMsg,
            time: displayTime,
            channel: (conv.channel || "whatsapp") as ChannelType,
            sentiment: conv.sentiment ? conv.sentiment.toLowerCase() : null,
            status: conv.status === 'open' ? 'active' : conv.status === 'resolved' ? 'resolved' : 'pending',
            unreadCount: 0,
            assignedTo: profilesMap[conv.user_id] || t("conv.unassigned"),
            messages,
            category: conv.category,
            metadata: conv.metadata,
            botEnabled: conv.bot_enabled || false,
            botEscalated: conv.bot_escalated || false,
            lastMessageAt: sortedMsgs.length > 0
              ? new Date(sortedMsgs[sortedMsgs.length - 1].sent_at || 0).getTime()
              : new Date(conv.created_at || 0).getTime(),
            userId: conv.user_id || null,
            agentRating: conv.agent_rating ?? null,
            agentRatingComment: conv.agent_rating_comment ?? null,
            agentRatedBy: conv.agent_rated_by ? (profilesMap[conv.agent_rated_by] || null) : null,
            aiRating: conv.ai_rating ?? null,
            aiRatingReason: conv.ai_rating_reason ?? null
          };
        });
        setConversations(mapped);
      }
    } catch (error: any) {
      console.error("Error fetching conversations:", error);
      if (showLoading) toast.error(t("conv.toast.loadError", { reason: error.message || t("conv.unknownReason") }));
    } finally {
      if (showLoading) setLoading(false);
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

  // عدّادات محلية من القائمة المجلوبة (محدودة بـ 100) — تُستخدم كاحتياط فقط
  const listStats = useMemo(() => ({
    total: conversations.length,
    active: conversations.filter((c) => c.status === "active").length,
    pending: conversations.filter((c) => c.status === "pending").length,
    resolved: conversations.filter((c) => c.status === "resolved").length,
  }), [conversations]);

  // عدّادات حقيقية من قاعدة البيانات كاملة (القائمة مقصوصة على 100 للأداء،
  // فالعدّ منها يسمّر «الإجمالي» على 100 مهما زادت المحادثات)
  const [globalStats, setGlobalStats] = useState<{ total: number; active: number; pending: number; resolved: number } | null>(null);

  const fetchGlobalStats = async () => {
    try {
      const base = () => supabase.from('conversations' as any).select('*', { count: 'exact', head: true }).neq('status', 'archived');
      const [{ count: total }, { count: open }, { count: resolved }] = await Promise.all([
        base(),
        base().eq('status', 'open'),
        base().eq('status', 'resolved'),
      ]);
      if (total !== null) {
        setGlobalStats({
          total: total || 0,
          active: open || 0,
          resolved: resolved || 0,
          pending: Math.max(0, (total || 0) - (open || 0) - (resolved || 0)),
        });
      }
    } catch { /* silent — نبقى على عدّادات القائمة */ }
  };

  useEffect(() => {
    fetchGlobalStats();
    const t = setInterval(fetchGlobalStats, 30000); // تحديث كل 30 ثانية
    return () => clearInterval(t);
  }, []);

  const stats = globalStats ?? listStats;

  // هل في فلترة/بحث فعّال؟ لو لا، نعرض العدد الحقيقي الكامل بدل طول القائمة المقصوصة على 100
  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    statusFilter !== "all" ||
    sentimentFilter !== "all" ||
    channelFilter !== "all" ||
    categoryFilter !== "all";

  const listedCount = hasActiveFilters
    ? sortedConversations.length
    : (globalStats?.total ?? sortedConversations.length);

  const handleViewConversation = (conv: Conversation) => {
    setSelectedConversation(conv);
    setEvaluationResult(null); // Clear previous evaluation
    setSuggestedReplies([]); // Clear previous suggestions
    // تحميل تقييمات ردود البوت المحفوظة سابقاً
    const savedFeedback = conv.metadata?.bot_feedback || {};
    const votes: Record<string, 'up' | 'down'> = {};
    Object.entries(savedFeedback).forEach(([msgId, fb]: [string, any]) => {
      if (fb?.vote === 'up' || fb?.vote === 'down') votes[msgId] = fb.vote;
    });
    setBotVotes(votes);
    fetchCustomerHistory(conv.customerPhone || ""); // ملف العميل — غير معطِّل للفتح
    setIsViewDialogOpen(true);
    // Mark as read
    setConversations(prev =>
      prev.map(c => c.id === conv.id ? { ...c, unreadCount: 0 } : c)
    );
    // Fetch suggestions for the selected conversation
    fetchSuggestedReplies(conv);
  };

  // فتح محادثة معيّنة قادمة من قسم "Rejected replies" في قاعدة المعرفة
  useEffect(() => {
    if (!openConversationId || loading) return;
    const conv = conversations.find(c => c.id === openConversationId);
    if (conv) {
      handleViewConversation(conv);
    }
    // نُصفّر الطلب سواء وُجدت المحادثة أو لا حتى لا يتكرر الفتح
    onConversationOpened?.();
  }, [openConversationId, loading, conversations]);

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
        throw new Error(t("conv.toast.noPhone"));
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
        throw new Error(errorData.error || t("conv.toast.sendGatewayFailed"));
      }

      const newMessage: Message = {
        id: `m${Date.now()}`,
        sender: "agent",
        content: replyMessage,
        time: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
      };

      setConversations(prev =>
        prev.map(c =>
          c.id === selectedConversation.id
            ? {
              ...c,
              messages: [...c.messages, newMessage],
              lastMessage: replyMessage,
              time: t("conv.time.now"),
              lastMessageAt: new Date().getTime(),
            }
            : c
        )
      );

      setSelectedConversation(prev =>
        prev ? { ...prev, messages: [...prev.messages, newMessage] } : null
      );

      setReplyMessage("");
      toast.success(t("conv.toast.replySent"));
    } catch (error: any) {
      console.error("Reply Error:", error);
      toast.error(t("conv.toast.errorOccurred", { message: error.message }));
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

      if (!response.ok) throw new Error(t("conv.toast.evalServerFailed"));
      const data = await response.json();
      if (!data.evaluation) throw new Error(t("conv.toast.evalServerFailed"));
      setEvaluationResult(data.evaluation);
      toast.success(t("conv.toast.evalDone"));
    } catch (error: any) {
      console.error(error);
      toast.error(t("conv.toast.errorOccurred", { message: error.message }));
    } finally {
      setIsEvaluating(false);
    }
  };

  // جلب قوالب الردود الجاهزة
  useEffect(() => {
    if (!sessionToken) return;
    (async () => {
      try {
        const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
        const res = await fetch(`${API_URL}/api/canned-responses`, {
          headers: { 'Authorization': `Bearer ${sessionToken}` }
        });
        if (res.ok) {
          const data = await res.json();
          setCannedTemplates(data.templates || []);
        }
      } catch { /* silent */ }
    })();
  }, [sessionToken]);

  // جلب تاريخ العميل الكامل (كل محادثاته السابقة برقم هاتفه)
  const fetchCustomerHistory = async (phone: string) => {
    setCustomerHistory(null);
    if (!phone) return;
    try {
      const { data } = await supabase
        .from('conversations' as any)
        .select('sentiment, category, metadata, created_at')
        .eq('customer_phone', phone)
        .order('created_at', { ascending: true })
        .limit(200);

      const list = (data as any[]) || [];
      if (!list.length) return;

      const negativeCount = list.filter(c => c.sentiment?.toLowerCase() === 'negative').length;
      const complaintsCount = list.filter(c => c.category === 'شكاوى' || c.category === 'رسوم غير متوقعة').length;
      const csat = list.map(c => c.metadata?.csat_score).filter((s: any) => typeof s === 'number');

      setCustomerHistory({
        totalConversations: list.length,
        negativeCount,
        complaintsCount,
        csatAvg: csat.length ? Number((csat.reduce((a: number, b: number) => a + b, 0) / csat.length).toFixed(1)) : null,
        csatCount: csat.length,
        firstContact: list[0]?.created_at || null,
        isRepeatComplainer: negativeCount >= 3 || complaintsCount >= 2,
      });
    } catch { /* silent */ }
  };

  // تعبئة القالب في حقل الرد مع استبدال اسم العميل
  const applyTemplate = (tpl: { text: string }) => {
    const name = selectedConversation?.customerName?.trim() || '';
    const displayName = name && !/^\+?\d+$/.test(name) ? name.split(' ')[0] : 'Dear customer';
    setReplyMessage(tpl.text.replace(/\{اسم_العميل\}/g, displayName));
  };

  const openTemplatesManager = () => {
    setEditTemplates(cannedTemplates.map(t => ({ ...t })));
    setIsTemplatesDialogOpen(true);
  };

  const saveTemplates = async () => {
    setSavingTemplates(true);
    try {
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
      const res = await fetch(`${API_URL}/api/canned-responses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionToken}`
        },
        body: JSON.stringify({ templates: editTemplates })
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setCannedTemplates(data.templates || []);
      setIsTemplatesDialogOpen(false);
      toast.success(t("conv.toast.templatesSaved"));
    } catch {
      toast.error(t("conv.toast.templatesSaveFailed"));
    } finally {
      setSavingTemplates(false);
    }
  };

  // تقييم رد البوت 👍/👎 — يُحفظ في metadata لتحسين قاعدة المعرفة
  const handleBotFeedback = async (messageId: string, vote: 'up' | 'down') => {
    if (!selectedConversation) return;
    const prev = botVotes[messageId];
    setBotVotes(v => ({ ...v, [messageId]: vote })); // تحديث متفائل

    try {
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(`${API_URL}/api/messages/${messageId}/bot-feedback`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`
        },
        body: JSON.stringify({ conversationId: selectedConversation.id, vote })
      });
      if (!res.ok) throw new Error();
      toast.success(vote === 'up' ? t("conv.toast.voteUp") : t("conv.toast.voteDown"));
    } catch {
      setBotVotes(v => (prev ? { ...v, [messageId]: prev } : (({ [messageId]: _, ...rest }) => rest)(v)));
      toast.error(t("conv.toast.voteFailed"));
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
      toast.success(t("conv.toast.assigned", { agent: selectedAgent }));
    } catch (err: any) {
      toast.error(err.message || t("conv.toast.assignFailed"));
    }
  };

  const handleArchive = async (conv: Conversation) => {
    try {
      await supabase
        .from('conversations' as any)
        .update({ status: 'archived' })
        .eq('id', conv.id);
      setConversations(prev => prev.filter(c => c.id !== conv.id));
      toast.success(t("conv.toast.archived"));
    } catch (err: any) {
      toast.error(err.message || t("conv.toast.archiveFailed"));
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
      toast.success(t("conv.toast.priority"));
    } catch (err: any) {
      toast.error(err.message || t("conv.toast.priorityFailed"));
    }
  };

  const handleMarkResolved = async (conv: Conversation) => {
    try {
      // الإغلاق يمر من نقطة مركزية بالباك إند (بدل تعديل status مباشرة من الواجهة) حتى
      // يتولّد تقييم الـAI للمحادثة تلقائياً بنفس لحظة الإغلاق، وتظهر خانة تقييم الموظف/المشرف.
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
      const { data: { session } } = await supabase.auth.getSession();
      const resolveRes = await fetch(`${API_URL}/api/conversations/${conv.id}/resolve`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${session?.access_token}` }
      });
      if (!resolveRes.ok) {
        const resolveData = await resolveRes.json().catch(() => null);
        throw new Error(resolveData?.error || `HTTP ${resolveRes.status}`);
      }

      setConversations(prev =>
        prev.map(c =>
          c.id === conv.id ? { ...c, status: "resolved" as const } : c
        )
      );
      toast.success(t("conv.toast.resolved"));

      // إرسال استبيان رضا العميل (CSAT) — لا يوقف العملية لو فشل، لكن لازم يظهر الفشل بدل ما يختفي بصمت
      try {
        const res = await fetch(`${API_URL}/api/conversations/${conv.id}/csat-request`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${session?.access_token}` }
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          console.error('[CSAT] Request failed:', res.status, data?.error);
          toast.warning(t("conv.toast.csatFailed", { reason: data?.error || `HTTP ${res.status}` }));
        } else if (data?.sent) {
          toast.info(t("conv.toast.csatSent"));
        }
      } catch (csatErr: any) {
        console.error('[CSAT] Request error:', csatErr);
        toast.warning(t("conv.toast.csatFailed", { reason: csatErr?.message || "network error" }));
      }
    } catch (err: any) {
      toast.error(err.message || t("conv.toast.updateFailed"));
    }
  };

  const handleSubmitAgentRating = async () => {
    if (!selectedConversation || agentRatingDraft.score < 1) return;
    setIsSubmittingAgentRating(true);
    try {
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(`${API_URL}/api/conversations/${selectedConversation.id}/agent-rating`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`
        },
        body: JSON.stringify({ score: agentRatingDraft.score, comment: agentRatingDraft.comment })
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || `HTTP ${res.status}`);

      const patch = {
        agentRating: agentRatingDraft.score,
        agentRatingComment: agentRatingDraft.comment,
        agentRatedBy: currentUserName
      };
      setSelectedConversation(prev => prev ? { ...prev, ...patch } : prev);
      setConversations(prev => prev.map(c => c.id === selectedConversation.id ? { ...c, ...patch } : c));
      toast.success(t("conv.rating.submitted"));
    } catch (err: any) {
      toast.error(t("conv.rating.submitFailed", { reason: err.message || "network error" }));
    } finally {
      setIsSubmittingAgentRating(false);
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
    "عبث",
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
      toast.success(t("conv.toast.categorized", { category }));
    } catch (err: any) {
      toast.error(err.message || t("conv.toast.categorizeFailed"));
    }
  };

  const handleExport = () => {
    // تصدير CSV بدل JSON
    const headers = ["ID", "Customer", "Last message", "Status", "Sentiment", "Channel", "Assigned agent"];
    const rows = sortedConversations.map(c => [
      c.id, c.customerName, c.lastMessage, c.status, c.sentiment, c.channel, c.assignedTo
    ]);
    const csvContent = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `conversations_${new Date().toLocaleDateString('en-US')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(t("conv.toast.exported"));
  };

  const handleRefresh = () => {
    fetchConversations();
    toast.success(t("conv.toast.refreshing"));
  };

  const clearFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setSentimentFilter("all");
    setChannelFilter("all");
    setCategoryFilter("all");
  };

  // أزرار سريعة تظهر عند مرور المؤشر على البطاقة (فتح / تم الحل)
  const QuickActions = ({ conv }: { conv: Conversation }) => (
    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200">
      <Button
        variant="ghost" size="icon"
        title={t("conv.actions.open")}
        className="h-8 w-8 hover:bg-primary/10 hover:text-primary"
        onClick={(e) => { e.stopPropagation(); handleViewConversation(conv); }}
      >
        <Eye className="h-4 w-4" />
      </Button>
      {conv.status !== 'resolved' && (
        <Button
          variant="ghost" size="icon"
          title={t("conv.actions.markResolved")}
          className="h-8 w-8 hover:bg-positive/10 hover:text-positive"
          onClick={(e) => { e.stopPropagation(); handleMarkResolved(conv); }}
        >
          <CheckCircle className="h-4 w-4" />
        </Button>
      )}
    </div>
  );

  // القائمة المنسدلة للإجراءات (مشتركة بين النمطين)
  const ActionsMenu = ({ conv }: { conv: Conversation }) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-muted" onClick={(e) => e.stopPropagation()}>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52 rounded-xl backdrop-blur-xl">
        <DropdownMenuItem className="gap-2 cursor-pointer font-bold" onClick={(e) => { e.stopPropagation(); handleViewConversation(conv); }}>
          <Eye className="h-4 w-4" />
          {t("conv.actions.viewDetails")}
        </DropdownMenuItem>
        <DropdownMenuItem className="gap-2 cursor-pointer font-bold" onClick={(e) => { e.stopPropagation(); handleAssignAgent(conv); }}>
          <Users className="h-4 w-4" />
          {t("conv.actions.assignSupervisor")}
        </DropdownMenuItem>
        <DropdownMenuItem className="gap-2 cursor-pointer font-bold" onClick={(e) => { e.stopPropagation(); handleMarkPriority(conv); }}>
          <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
          {t("conv.actions.markPriority")}
        </DropdownMenuItem>

        {/* Category submenu */}
        <DropdownMenuSeparator />
        <div className="px-2 py-1">
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground font-bold mb-2">
            <Tag className="h-3.5 w-3.5" aria-hidden="true" />
            {t("conv.actions.changeCategory")}
          </p>
          <div className="grid grid-cols-1 gap-0.5 max-h-40 overflow-y-auto">
            {ALL_CATEGORIES.map(cat => (
              <button
                key={cat}
                className={`flex items-center gap-1.5 text-right text-xs px-2 py-1.5 rounded-md hover:bg-primary/10 hover:text-primary transition-colors font-medium w-full ${conv.category === cat ? 'bg-primary/10 text-primary font-bold' : 'text-foreground/80'
                  }`}
                onClick={(e) => { e.stopPropagation(); handleChangeCategory(conv, cat); }}
              >
                <Check className={`h-3.5 w-3.5 shrink-0 ${conv.category === cat ? 'opacity-100' : 'opacity-0'}`} aria-hidden="true" />
                {cat}
              </button>
            ))}
          </div>
        </div>

        <DropdownMenuSeparator />
        <DropdownMenuItem className="gap-2 cursor-pointer font-bold text-positive" onClick={(e) => { e.stopPropagation(); handleMarkResolved(conv); }}>
          <CheckCircle className="h-4 w-4" />
          {t("conv.actions.resolved")}
        </DropdownMenuItem>
        <DropdownMenuItem className="gap-2 cursor-pointer font-bold text-destructive" onClick={(e) => { e.stopPropagation(); handleArchive(conv); }}>
          <Archive className="h-4 w-4" />
          {t("conv.actions.archive")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  // لون الشريط الجانبي حسب الأولوية: احتيال (أحمر) > سلبي (أحمر) > نشط (أخضر) > غير ذلك (شفاف)
  const priorityBar = (conv: Conversation) => {
    const isFraud = conv.category === 'احتيال' || conv.metadata?.is_fraud;
    if (isFraud) return 'bg-red-600 shadow-[0_0_14px_hsl(0_72%_51%/0.8)]';
    if (conv.sentiment === 'negative') return 'bg-negative shadow-[0_0_14px_hsl(var(--negative)/0.8)]';
    if (conv.status === 'active') return 'bg-primary shadow-[0_0_12px_hsl(var(--primary)/0.7)]';
    return 'bg-transparent';
  };

  // صف الشارات العلوية (جديد/احتيال/CSAT/SLA/تصنيف)
  const renderBadges = (conv: Conversation, dense = false) => {
    const slaBadge = (() => {
      if (conv.status === 'resolved') return null;
      const last = conv.messages[conv.messages.length - 1];
      if (!last || last.sender !== 'customer') return null;
      const waitedMin = Math.floor((currentTime - conv.lastMessageAt) / 60000);
      if (waitedMin < 5) return null;
      const isCritical = waitedMin >= 15;
      return (
        <Badge
          title={t("conv.waitingTip", { count: waitedMin })}
          className={`h-5 gap-1 px-2 text-[10px] font-bold border-none shadow-sm ${isCritical ? 'bg-negative text-negative-foreground animate-pulse-subtle' : 'bg-secondary text-secondary-foreground'}`}
        >
          <Clock className="h-2.5 w-2.5" aria-hidden="true" />
          {t("conv.noReply", { count: waitedMin })}
        </Badge>
      );
    })();
    return (
      <>
        {(currentTime - conv.lastMessageAt) < 300000 && (
          <Badge className="h-5 px-2 bg-blue-500 text-[10px] font-bold border-none shadow-sm shadow-blue-500/20">{t("conv.badgeNew")}</Badge>
        )}
        {(conv.category === 'احتيال' || conv.metadata?.is_fraud) && (
          <Badge className="h-5 px-2 bg-red-600 text-[10px] font-bold border-none shadow-sm shadow-red-500/20">{t("conv.badgeFraud")}</Badge>
        )}
        {slaBadge}
        {!dense && conv.metadata?.csat_score && (
          <Badge
            title={t("conv.csatTip", { score: conv.metadata.csat_score })}
            className={`h-5 gap-0.5 px-2 text-[10px] font-bold border-none shadow-sm ${conv.metadata.csat_score >= 4 ? 'bg-positive text-positive-foreground' : conv.metadata.csat_score === 3 ? 'bg-secondary text-secondary-foreground' : 'bg-negative text-negative-foreground'}`}
          >
            <Star className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
            {conv.metadata.csat_score}/5
          </Badge>
        )}
        {!dense && conv.category && (
          <Badge variant="outline" className="h-5 px-2 text-[10px] font-bold bg-primary/5 border-primary/20 text-primary">
            {conv.category}
          </Badge>
        )}
      </>
    );
  };

  // بطاقة محادثة واحدة — تدعم النمط المريح والمضغوط
  const renderCard = (conv: Conversation, idx: number) => {
    const delay = { animationDelay: `${Math.min(idx * 40, 400)}ms` } as React.CSSProperties;

    if (viewMode === 'compact') {
      return (
        <div
          key={conv.id}
          onClick={() => handleViewConversation(conv)}
          className="group relative flex cursor-pointer items-center gap-3 py-2.5 pr-4 pl-2 rounded-xl border transition-all duration-200 animate-slide-up bg-card shadow-sm border-border/50 hover:border-primary/40 hover:bg-primary/[0.03]"
          style={delay}
        >
          <div className={`absolute right-0 inset-y-2 w-1 rounded-full ${priorityBar(conv)}`} />
          {/* أفاتار صغير */}
          <div className="relative shrink-0">
            <div className={`flex h-9 w-9 items-center justify-center rounded-lg font-black text-sm text-white ${conv.sentiment === 'negative' ? 'gradient-danger' : conv.status === 'active' ? 'gradient-primary' : conv.status === 'resolved' ? 'gradient-gold text-secondary-foreground' : 'bg-muted-foreground/70'}`}>
              {conv.customerName.charAt(0)}
            </div>
            <div className="absolute -left-1 -bottom-1 bg-background p-0.5 rounded-md border border-border">
              <ChannelIcon channel={conv.channel} size="sm" />
            </div>
          </div>
          {/* الاسم + الشارات */}
          <div className="flex items-center gap-2 shrink-0 min-w-[150px] max-w-[240px]">
            <span className="text-sm font-bold truncate">{conv.customerName}</span>
            {conv.unreadCount > 0 && (
              <span className="flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-destructive text-[9px] font-black text-white">{conv.unreadCount}</span>
            )}
          </div>
          <div className="hidden md:flex items-center gap-1.5 shrink-0">{renderBadges(conv, true)}</div>
          {/* آخر رسالة */}
          <p className="flex-1 line-clamp-1 text-xs text-foreground/70 font-medium min-w-0">
            {sanitizeMessage(conv.lastMessage) || t("conv.startNew")}
          </p>
          {/* الوقت + المشاعر + الإجراءات */}
          <span className="hidden sm:block text-[11px] font-bold text-muted-foreground shrink-0" title={conv.time}>{relativeTime(conv.lastMessageAt, currentTime, t)}</span>
          <div className="shrink-0"><SentimentBadge sentiment={conv.sentiment} /></div>
          <div className="flex items-center shrink-0">
            <QuickActions conv={conv} />
            <ActionsMenu conv={conv} />
          </div>
        </div>
      );
    }

    if (viewMode === 'grid') {
      return (
        <div
          key={conv.id}
          onClick={() => handleViewConversation(conv)}
          className="group relative flex cursor-pointer flex-col gap-3 p-4 rounded-2xl border transition-all duration-300 animate-slide-up hover:-translate-y-[2px] bg-card shadow-card border-border/60 dark:border-white/[0.06] hover:border-primary/40 hover:shadow-card-hover backdrop-blur-sm"
          style={delay}
        >
          <div className={`absolute inset-x-3 top-0 h-1 rounded-full ${priorityBar(conv)}`} />

          {/* رأس البطاقة: أفاتار + اسم + عدد غير المقروء */}
          <div className="flex items-start gap-3 pt-1">
            <div className="relative shrink-0">
              <div className={`flex h-11 w-11 items-center justify-center rounded-xl font-black text-base text-white ${conv.unreadCount > 0 ? 'pulse-ring' : ''} ${conv.sentiment === 'negative' ? 'gradient-danger' : conv.status === 'active' ? 'gradient-primary' : conv.status === 'resolved' ? 'gradient-gold text-secondary-foreground' : 'bg-muted-foreground/70'}`}>
                {conv.customerName.charAt(0)}
              </div>
              <div className="absolute -left-1 -bottom-1 bg-background p-0.5 rounded-md border border-border">
                <ChannelIcon channel={conv.channel} size="sm" />
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold truncate">{conv.customerName}</span>
                {conv.unreadCount > 0 && (
                  <span className="flex h-4 min-w-4 px-1 shrink-0 items-center justify-center rounded-full bg-destructive text-[9px] font-black text-white">{conv.unreadCount}</span>
                )}
              </div>
              <span className="text-[11px] font-bold text-muted-foreground" title={conv.time}>{relativeTime(conv.lastMessageAt, currentTime, t)}</span>
            </div>
          </div>

          {/* الشارات */}
          <div className="flex items-center gap-1.5 flex-wrap">{renderBadges(conv, true)}</div>

          {/* آخر رسالة */}
          <p className="line-clamp-2 text-xs text-foreground/70 font-medium min-h-[2.2em]">
            {sanitizeMessage(conv.lastMessage) || t("conv.startNew")}
          </p>

          {/* التذييل: الحالة + المشاعر + الإجراءات */}
          <div className="mt-auto flex items-center justify-between gap-2 pt-2 border-t border-border/40">
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusColors[conv.status]}`}>
              {conv.status === 'active' ? t('conv.status.active') : conv.status === 'resolved' ? t('conv.status.resolved') : t('conv.status.pending')}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              <SentimentBadge sentiment={conv.sentiment} />
              <QuickActions conv={conv} />
              <ActionsMenu conv={conv} />
            </div>
          </div>
        </div>
      );
    }

    // النمط المريح (البطاقة الكبيرة)
    return (
      <div
        key={conv.id}
        onClick={() => handleViewConversation(conv)}
        className="group relative flex cursor-pointer items-center gap-4 p-5 rounded-2xl border transition-all duration-300 animate-slide-up hover:-translate-y-[2px] bg-card dark:bg-card shadow-card border-border/60 dark:border-white/[0.06] hover:border-primary/40 hover:shadow-card-hover backdrop-blur-sm"
        style={delay}
      >
        <div className={`absolute right-0 inset-y-3 w-1 rounded-full transition-all duration-300 ${priorityBar(conv)}`} />

        {/* Avatar */}
        <div className="relative">
          <div className={`flex h-14 w-14 items-center justify-center rounded-2xl font-black text-xl text-white transition-all duration-300 group-hover:scale-105 group-hover:rotate-1 ${conv.unreadCount > 0 ? 'pulse-ring' : ''} ${conv.sentiment === 'negative' ? 'gradient-danger shadow-lg shadow-negative/30' : conv.status === 'active' ? 'gradient-primary shadow-lg shadow-primary/30' : conv.status === 'resolved' ? 'gradient-gold text-secondary-foreground shadow-lg shadow-secondary/30' : 'bg-muted-foreground/70 shadow-lg'}`}>
            {conv.customerName.charAt(0)}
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

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold tracking-tight truncate max-w-[200px]">{conv.customerName}</span>
              <div className="flex items-center gap-1.5 flex-wrap">{renderBadges(conv)}</div>
            </div>
            <span className="text-xs font-bold text-muted-foreground bg-muted/50 px-2 py-1 rounded-lg" title={conv.time}>{relativeTime(conv.lastMessageAt, currentTime, t)}</span>
          </div>

          <p className="line-clamp-1 text-sm text-foreground/80 font-medium mb-2">
            {sanitizeMessage(conv.lastMessage) || t("conv.startNew")}
          </p>

          <div className="flex items-center gap-4 text-xs font-bold text-muted-foreground/70">
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-primary/40" />
              <span>{conv.assignedTo}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className={`px-2 py-0.5 rounded-full text-[10px] ${statusColors[conv.status]}`}>
                {conv.status === 'active' ? t('conv.status.active') : conv.status === 'resolved' ? t('conv.status.resolved') : t('conv.status.pending')}
              </span>
            </div>
          </div>
        </div>

        {/* Sentiment & Actions */}
        <div className="flex flex-col items-end gap-3 px-4 border-r border-border/30">
          <div className="flex items-center gap-1">
            <SentimentBadge sentiment={conv.sentiment} />
            {conv.metadata?.current_sentiment && conv.metadata.current_sentiment !== conv.sentiment && (
              <span
                title={t("conv.lastMessageTip", { sentiment: conv.metadata.current_sentiment === 'positive' ? t('charts.positive') : conv.metadata.current_sentiment === 'negative' ? t('charts.negative') : t('charts.neutral') })}
                className={`text-xs rounded-full px-1.5 py-0.5 border font-medium ${conv.metadata.current_sentiment === 'positive' ? 'bg-positive/15 text-positive border-positive/30' : conv.metadata.current_sentiment === 'negative' ? 'bg-negative/15 text-negative border-negative/30' : 'bg-muted text-muted-foreground border-border'}`}
              >
                {conv.metadata.current_sentiment === 'positive' ? '↑' : conv.metadata.current_sentiment === 'negative' ? '↓' : '→'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1">
            <QuickActions conv={conv} />
            <ActionsMenu conv={conv} />
          </div>
        </div>
      </div>
    );
  };

  // تجميع المحادثات حسب الأولوية إلى أقسام
  const conversationGroups = useMemo(() => {
    const needsReply: Conversation[] = [];
    const active: Conversation[] = [];
    const resolved: Conversation[] = [];
    for (const conv of sortedConversations) {
      if (conv.status === 'resolved') { resolved.push(conv); continue; }
      const last = conv.messages[conv.messages.length - 1];
      const waitingOnUs = last && last.sender === 'customer';
      const isFraud = conv.category === 'احتيال' || conv.metadata?.is_fraud;
      if (waitingOnUs || isFraud) needsReply.push(conv);
      else active.push(conv);
    }
    return [
      { key: 'needsReply', title: t('conv.groups.needsReply'), accent: 'text-negative', items: needsReply },
      { key: 'active', title: t('conv.groups.active'), accent: 'text-primary', items: active },
      { key: 'resolved', title: t('conv.groups.resolved'), accent: 'text-muted-foreground', items: resolved },
    ].filter(g => g.items.length > 0);
  }, [sortedConversations, currentTime, t]);

  const showGroups = groupByPriority && !hasActiveFilters;

  return (
    <div className="space-y-6">
      {/* ── HERO BANNER ── */}
      <div className="hero-banner relative overflow-hidden rounded-3xl">
        {/* Dot-grid overlay */}
        <div className="absolute inset-0 pointer-events-none opacity-[0.05]"
          style={{ backgroundImage: "radial-gradient(hsl(212 100% 85%) 1px, transparent 1px)", backgroundSize: "24px 24px" }} />
        {/* Glow orbs */}
        <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full"
          style={{ background: "radial-gradient(circle, hsl(212,90%,35%) 0%, transparent 60%)", opacity: 0.28 }} />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-52 w-52 rounded-full"
          style={{ background: "radial-gradient(circle, hsl(3,75%,58%) 0%, transparent 65%)", opacity: 0.18 }} />
        <div className="pointer-events-none absolute top-1/2 left-[15%] -translate-y-1/2 h-36 w-36 rounded-full"
          style={{ background: "radial-gradient(circle, hsl(183,65%,42%) 0%, transparent 70%)", opacity: 0.13 }} />

        <div className="relative z-10 p-8">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 mb-6">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm border border-white/25 shadow-lg">
                  <MessageSquare className="h-6 w-6 text-white" />
                </div>
                <h1 className="text-3xl font-black text-white tracking-tight">{t("conv.hero.title")}</h1>
              </div>
              <p className="text-white/55 font-medium text-sm">{t("conv.hero.subtitle")}</p>
            </div>

            {/* Quick stats pills */}
            <div className="flex gap-3 flex-wrap">
              {[
                { label: t("conv.stats.total"), value: stats.total, cls: "bg-white/15 border-white/20" },
                { label: t("conv.stats.active"),      value: stats.active,   cls: "bg-emerald-500/25 border-emerald-400/40" },
                { label: t("conv.stats.waiting"),   value: stats.pending,  cls: "bg-amber-500/25 border-amber-400/40" },
                { label: t("conv.stats.resolved"),    value: stats.resolved, cls: "bg-sky-500/25 border-sky-400/40" },
              ].map(s => (
                <div key={s.label} className={`${s.cls} backdrop-blur-sm border rounded-2xl px-5 py-3 text-center min-w-[76px]`}>
                  <div className="text-2xl font-black text-white leading-none">{s.value}</div>
                  <div className="text-[11px] font-bold text-white/60 mt-0.5">{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* AI auto-reply toggle — managers and admins only */}
          {(role === 'manager' || role === 'admin') && (
            <div className="flex items-center gap-4 bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl px-5 py-3 w-fit">
              <Sparkles className="h-5 w-5 text-amber-300 flex-shrink-0 animate-pulse" />
              <div>
                <div className="text-sm font-bold text-white">{t("conv.autoResponder.title")}</div>
                <div className="text-xs text-white/55">{t("conv.autoResponder.desc")}</div>
              </div>
              <Switch checked={isAutoReplyEnabled} onCheckedChange={handleToggleAutoReply} disabled={isUpdatingSetting} />
            </div>
          )}
        </div>
      </div>

      {/* Search & Filters Row */}
      <div className="card-elevated rounded-2xl p-4 mb-8 sticky top-4 z-10 shadow-elevated dark:glass dark:bg-card/70 border-primary/15">
        <div className="flex flex-col gap-4 md:flex-row md:items-center">
          {/* Refined Search with Icon Animation */}
          <div className="relative flex-1 group">
            <Search className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" />
            <Input
              placeholder={t("conv.searchPlaceholder")}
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
                value: statusFilter, onChange: setStatusFilter, placeholder: t("conv.filters.status"), options: [
                  { val: "all", label: t("conv.filters.allStatuses") },
                  { val: "active", label: t("conv.filters.activeNow") },
                  { val: "pending", label: t("conv.status.pending") },
                  { val: "resolved", label: t("conv.status.resolved") }
                ]
              },
              {
                value: sentimentFilter, onChange: setSentimentFilter, placeholder: t("conv.filters.sentiment"), options: [
                  { val: "all", label: t("conv.filters.allSentiments") },
                  { val: "positive", label: t("charts.positive") },
                  { val: "neutral", label: t("charts.neutral") },
                  { val: "negative", label: t("charts.negative") }
                ]
              },
              {
                value: categoryFilter, onChange: setCategoryFilter, placeholder: t("conv.filters.category"), options: [
                  { val: "all", label: t("conv.filters.allCategories") },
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
                  { val: "استفسارات عامة", label: "استفسارات عامة" },
                  { val: "عبث", label: t("conv.filters.spam") }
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
              {t("conv.export")}
            </Button>
          </div>
        </div>
      </div>

      {/* Enhanced Conversations List Layout */}
      <div className="mb-10 min-h-[400px]">
        <div className="flex items-center justify-between mb-4 px-2">
          <h2 className="text-xl font-bold flex items-center gap-2">
            {t("conv.listTitle")}
            <Badge variant="secondary" className="rounded-full px-3">{listedCount}</Badge>
          </h2>
          <div className="flex items-center gap-2">
            {searchQuery && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="text-primary font-bold">
                {t("conv.resetSearch")}
              </Button>
            )}
            {/* تجميع حسب الأولوية (يظهر فقط بلا فلاتر) */}
            {!hasActiveFilters && (
              <Button
                variant={groupByPriority ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setGroupByPriority(v => !v)}
                className="gap-1.5 font-bold rounded-lg"
                title={t("conv.groupByPriority")}
              >
                <ListFilter className="h-4 w-4" />
                {t("conv.group")}
              </Button>
            )}
            {/* تبديل نمط العرض: مريح / مضغوط */}
            <div className="flex items-center rounded-lg border border-border/60 p-0.5">
              <Button
                variant={viewMode === 'comfortable' ? "secondary" : "ghost"}
                size="icon"
                className="h-7 w-7 rounded-md"
                onClick={() => setViewMode('comfortable')}
                title={t("conv.viewComfortable")}
              >
                <LayoutList className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === 'compact' ? "secondary" : "ghost"}
                size="icon"
                className="h-7 w-7 rounded-md"
                onClick={() => setViewMode('compact')}
                title={t("conv.viewCompact")}
              >
                <Rows3 className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === 'grid' ? "secondary" : "ghost"}
                size="icon"
                className="h-7 w-7 rounded-md"
                onClick={() => setViewMode('grid')}
                title={t("conv.viewGrid")}
              >
                <LayoutGrid className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        <div className={!showGroups && viewMode === 'grid' ? "grid gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-3" : "grid gap-3"}>
            {loading ? (
              <div className="col-span-full flex h-60 items-center justify-center">
                <RefreshCw className="h-8 w-8 animate-spin text-primary opacity-50" />
              </div>
            ) : sortedConversations.length === 0 ? (
              <Card className="col-span-full border-dashed border-2 bg-muted/20">
                <CardContent className="flex h-60 flex-col items-center justify-center gap-4 text-center">
                  <div className="p-4 rounded-full bg-muted/50">
                    <MessageSquare className="h-12 w-12 text-muted-foreground/50" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold">{t("conv.emptyTitle")}</h3>
                    <p className="text-muted-foreground">{t("conv.emptyDesc")}</p>
                  </div>
                  <Button onClick={clearFilters} variant="outline" className="rounded-xl">{t("conv.showAll")}</Button>
                </CardContent>
              </Card>
            ) : showGroups ? (
              conversationGroups.map((group) => {
                const isCollapsed = collapsedGroups[group.key];
                return (
                  <div key={group.key} className="space-y-3">
                    <button
                      onClick={() => setCollapsedGroups(p => ({ ...p, [group.key]: !p[group.key] }))}
                      className="flex w-full items-center gap-2 px-2 pt-2 text-sm font-bold text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <ChevronDown className={`h-4 w-4 transition-transform ${isCollapsed ? '-rotate-90' : ''}`} />
                      <span className={group.accent}>{group.title}</span>
                      <Badge variant="secondary" className="rounded-full px-2 h-5 text-[11px]">{group.items.length}</Badge>
                    </button>
                    {!isCollapsed && (
                      <div className={viewMode === 'grid' ? "grid gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-3" : "grid gap-3"}>
                        {group.items.map((conv, i2) => renderCard(conv, i2))}
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              sortedConversations.map((conv, idx) => renderCard(conv, idx))
            )}
        </div>
      </div>

      {/* View Conversation Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className={isChatFullscreen ? "max-w-full w-screen h-screen m-0 p-6 rounded-none flex flex-col" : "h-[88vh] max-w-2xl overflow-hidden flex flex-col"}>
          <DialogHeader className="shrink-0 relative pr-8">
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-6 top-0 h-6 w-6 text-muted-foreground hover:bg-muted"
              onClick={() => setIsChatFullscreen(!isChatFullscreen)}
            >
              {isChatFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </Button>
            <DialogTitle className="flex items-center gap-3 mt-2">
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
                    <div className="flex items-center gap-1.5 rounded-lg border border-border bg-muted/40 px-2 py-1">
                      <Bot className={`h-4 w-4 ${selectedConversation.botEnabled ? "text-primary" : "text-muted-foreground"}`} />
                      <span className="text-xs font-normal text-muted-foreground">{t("conv.aiAssistant")}</span>
                      <Switch
                        checked={!!selectedConversation.botEnabled}
                        onCheckedChange={handleToggleBot}
                      />
                    </div>
                    {selectedConversation.botEscalated && (
                      <Badge variant="destructive" className="text-xs">{t("conv.transferToAgent")}</Badge>
                    )}
                    <ChannelIcon channel={selectedConversation.channel} size="sm" />
                    <SentimentBadge sentiment={selectedConversation.sentiment} />
                    {selectedConversation.category && (
                      <Badge variant="outline" className="h-5 px-2 text-[10px] font-bold bg-primary/5 border-primary/20 text-primary">
                        {selectedConversation.category}
                      </Badge>
                    )}
                  </>
                )}
              </div>
            </DialogTitle>
            <DialogDescription>
              {t("conv.assignee")}: {selectedConversation?.assignedTo} • {selectedConversation?.time}
            </DialogDescription>
          </DialogHeader>

          {/* ملف العميل الموحّد — تاريخه عبر كل المحادثات */}
          {customerHistory && customerHistory.totalConversations > 1 && (
            <div className="shrink-0 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-muted/30 px-3 py-2 text-xs">
              <span className="font-bold text-muted-foreground">{t("conv.customerHistory")}</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-card border border-border px-2 py-0.5 font-bold" data-numeric>
                <MessageSquare className="h-3 w-3 text-primary" aria-hidden="true" />
                {t("conv.convCount", { count: customerHistory.totalConversations })}
              </span>
              {customerHistory.negativeCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-negative/10 text-negative px-2 py-0.5 font-bold" data-numeric>
                  {t("conv.negativeCount", { count: customerHistory.negativeCount })}
                </span>
              )}
              {customerHistory.csatAvg !== null && (
                <span className="inline-flex items-center gap-1 rounded-full bg-secondary/15 px-2 py-0.5 font-bold" data-numeric>
                  <Star className="h-3 w-3 fill-current text-secondary" aria-hidden="true" />
                  {customerHistory.csatAvg}/5
                </span>
              )}
              {customerHistory.firstContact && (
                <span className="text-muted-foreground">
                  {t("conv.customerSince", { date: new Date(customerHistory.firstContact).toLocaleDateString(t("team.dateLocale"), { month: 'long', year: 'numeric' }) })}
                </span>
              )}
              {customerHistory.isRepeatComplainer && (
                <Badge className="h-5 px-2 bg-negative text-negative-foreground text-[10px] font-bold border-none">
                  <AlertTriangle className="h-2.5 w-2.5 me-1" aria-hidden="true" />
                  {t("conv.repeatComplainer")}
                </Badge>
              )}
            </div>
          )}

          {/* تقييم المحادثة من 3 أطراف: العميل (CSAT)، الـAI (تلقائي عند الإغلاق)، والموظف/المشرف */}
          {selectedConversation?.status === 'resolved' && (
            (user?.id === selectedConversation.userId || role === 'manager' || role === 'admin')
          ) && (
            <div className="shrink-0 grid gap-3 rounded-xl border border-border bg-muted/30 px-3 py-3 text-xs sm:grid-cols-3">
              <div>
                <p className="mb-1 font-bold text-muted-foreground">{t("conv.rating.customerLabel")}</p>
                <p className="font-bold">
                  {selectedConversation.metadata?.csat_score ? `${selectedConversation.metadata.csat_score}/5` : "—"}
                </p>
              </div>

              <div>
                <p className="mb-1 font-bold text-muted-foreground">{t("conv.rating.aiLabel")}</p>
                {selectedConversation.aiRating ? (
                  <>
                    <p className="font-bold">{selectedConversation.aiRating}/5</p>
                    {selectedConversation.aiRatingReason && (
                      <p className="mt-0.5 text-muted-foreground">{selectedConversation.aiRatingReason}</p>
                    )}
                  </>
                ) : (
                  <p className="text-muted-foreground">{t("conv.rating.aiPending")}</p>
                )}
              </div>

              <div>
                <p className="mb-1 font-bold text-muted-foreground">{t("conv.rating.agentLabel")}</p>
                <div className="mb-1.5 flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setAgentRatingDraft(d => ({ ...d, score: n }))}
                      aria-label={String(n)}
                    >
                      <Star className={`h-4 w-4 ${n <= agentRatingDraft.score ? "fill-secondary text-secondary" : "text-muted-foreground"}`} />
                    </button>
                  ))}
                </div>
                <Textarea
                  value={agentRatingDraft.comment}
                  onChange={(e) => setAgentRatingDraft(d => ({ ...d, comment: e.target.value }))}
                  placeholder={t("conv.rating.commentPlaceholder")}
                  className="mb-1.5 min-h-[52px] text-xs"
                />
                <Button
                  size="sm"
                  className="h-7 text-xs"
                  disabled={agentRatingDraft.score < 1 || isSubmittingAgentRating}
                  onClick={handleSubmitAgentRating}
                >
                  {t("conv.rating.submit")}
                </Button>
                {selectedConversation.agentRatedBy && (
                  <p className="mt-1 text-muted-foreground">{t("conv.rating.ratedBy", { name: selectedConversation.agentRatedBy })}</p>
                )}
              </div>
            </div>
          )}

          {/* Messages */}
          <div className="relative flex-1 min-h-[120px] flex flex-col overflow-hidden">
          <ScrollArea className="rounded-lg border border-border bg-muted/30 flex-1 min-h-0 h-full">
            <div className="space-y-4 p-4" ref={messagesContainerRef}>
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
                          alt={t("conv.imageFromCustomer")}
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
                            {t("conv.audioUnsupported")}
                          </audio>
                        </div>
                        {msg.transcription && (
                          <div className="bg-primary/5 p-3 rounded-md border-r-4 border-primary text-sm italic text-muted-foreground animate-in fade-in slide-in-from-right-1">
                            <p className="font-semibold text-xs mb-1 not-italic text-primary opacity-70">{t("conv.audioToText")}</p>
                            "{msg.transcription}"
                          </div>
                        )}
                      </div>
                    )}
                    {/* Show content only if it's not a simple media label or if there's no media */}
                    {!((msg.mediaType === 'image' || msg.mediaType === 'audio' || msg.mediaType === 'sticker') &&
                      (msg.content === '[Image]' || msg.content === '[Voice message]' || msg.content === '[ملصق]' || !msg.content.trim())
                    ) && (
                        <p className="text-sm whitespace-pre-wrap">{sanitizeMessage(msg.content)}</p>
                      )}
                    <div className="mt-1 flex items-center justify-between gap-3">
                      <p className={`text-xs ${msg.sender === "agent" ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                        {isBotMessage(msg) && <Bot className="inline h-3 w-3 me-1" aria-hidden="true" />}
                        {msg.time}
                      </p>

                      {/* تقييم رد البوت */}
                      {isBotMessage(msg) && !msg.id.startsWith('m') && (
                        <div className="flex items-center gap-0.5">
                          <button
                            onClick={() => handleBotFeedback(msg.id, 'up')}
                            aria-label={t("conv.helpfulReply")}
                            title={t("conv.helpfulReply")}
                            className={`rounded-md p-1 transition-all ${
                              botVotes[msg.id] === 'up'
                                ? 'bg-white/25 text-white'
                                : 'text-primary-foreground/50 hover:text-white hover:bg-white/15'
                            }`}
                          >
                            <ThumbsUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleBotFeedback(msg.id, 'down')}
                            aria-label={t("conv.unhelpfulReply")}
                            title={t("conv.unhelpfulReply")}
                            className={`rounded-md p-1 transition-all ${
                              botVotes[msg.id] === 'down'
                                ? 'bg-white/25 text-white'
                                : 'text-primary-foreground/50 hover:text-white hover:bg-white/15'
                            }`}
                          >
                            <ThumbsDown className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>
          <Button
            variant="default"
            size="icon"
            title={t("conv.scrollLatest")}
            className="absolute bottom-3 left-3 z-20 h-10 w-10 rounded-full shadow-lg shadow-primary/30 hover:scale-110 transition-transform"
            onClick={() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })}
          >
            <ChevronDown className="h-5 w-5" />
          </Button>
          </div>

          {evaluationResult && (
            <div className="shrink-0 bg-primary/5 border border-primary/20 rounded-lg p-4 space-y-2 max-h-[150px] overflow-y-auto">
              <div className="flex justify-between items-center mb-2">
                <h4 className="font-bold flex items-center gap-2 text-primary">
                  <Sparkles className="h-4 w-4" /> {t("conv.evalTitle")}
                </h4>
                <div className="text-sm font-bold bg-primary text-primary-foreground px-2 py-1 rounded">
                  {t("conv.evalScore")}: {evaluationResult.overall_score}/10
                </div>
              </div>
              <p className="text-sm text-foreground/90"><strong>{t("conv.evalSummary")}</strong> {evaluationResult.summary}</p>
              {evaluationResult.strengths && evaluationResult.strengths.length > 0 && (
                <p className="text-xs text-positive"><strong>{t("conv.evalStrengths")}</strong> {evaluationResult.strengths.join(', ')}</p>
              )}
              {evaluationResult.improvements && evaluationResult.improvements.length > 0 && (
                <p className="text-xs text-destructive"><strong>{t("conv.evalImprovements")}</strong> {evaluationResult.improvements.join(', ')}</p>
              )}
            </div>
          )}

          {/* Reply Input */}
          {/* AI Suggested Replies */}
          {suggestedReplies.length > 0 && (
            <div className="shrink-0 flex flex-wrap gap-2 mb-3 max-h-24 overflow-y-auto animate-in fade-in slide-in-from-bottom-2">
              <span className="text-xs text-muted-foreground w-full mb-1 flex items-center gap-1">
                <Sparkles className="h-3 w-3 text-amber-500" /> {t("conv.suggestedReplies")}
              </span>
              {suggestedReplies.map((suggestion, idx) => (
                <button
                  key={idx}
                  onClick={() => setReplyMessage(suggestion)}
                  className="text-xs bg-secondary/10 text-foreground border border-secondary/30 px-3 py-1.5 rounded-full hover:bg-secondary/20 hover:border-secondary/50 transition-colors duration-200"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}

          <div className="shrink-0 flex gap-2">
            {/* قوالب الردود الجاهزة */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" title={t("conv.cannedTemplates")} aria-label={t("conv.cannedTemplates")}>
                  <FileBox className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-72 rounded-xl">
                <p className="px-2 py-1.5 text-xs font-bold text-muted-foreground">{t("conv.cannedTemplates")}</p>
                <DropdownMenuSeparator />
                {cannedTemplates.length === 0 ? (
                  <p className="px-2 py-3 text-xs text-muted-foreground text-center">{t("conv.noTemplates")}</p>
                ) : (
                  <div className="max-h-64 overflow-y-auto">
                    {cannedTemplates.map(tpl => (
                      <DropdownMenuItem
                        key={tpl.id}
                        className="flex-col items-start gap-0.5 cursor-pointer"
                        onClick={() => applyTemplate(tpl)}
                      >
                        <span className="text-sm font-bold">{tpl.title}</span>
                        <span className="text-xs text-muted-foreground line-clamp-2">{tpl.text}</span>
                      </DropdownMenuItem>
                    ))}
                  </div>
                )}
                {(role === 'manager' || role === 'admin') && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="gap-2 cursor-pointer font-bold text-primary" onClick={openTemplatesManager}>
                      <Pencil className="h-3.5 w-3.5" />
                      {t("conv.manageTemplates")}
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            <Input
              placeholder={isRecording ? t("conv.recordingPlaceholder") : t("conv.replyPlaceholder")}
              value={replyMessage}
              onChange={(e) => setReplyMessage(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendReply()}
              className="flex-1"
              disabled={isTranscribing}
            />
            <Button
              type="button"
              onClick={toggleRecording}
              size="icon"
              variant={isRecording ? "destructive" : "outline"}
              disabled={isTranscribing}
              title={isRecording ? t("conv.stopRecording") : t("conv.voiceDictation")}
            >
              {isTranscribing ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : isRecording ? (
                <Square className="h-4 w-4" />
              ) : (
                <Mic className="h-4 w-4" />
              )}
            </Button>
            <Button onClick={handleSendReply} size="icon">
              <Send className="h-4 w-4" />
            </Button>
          </div>

          <DialogFooter className="shrink-0 gap-2 sm:justify-between items-center w-full">
            <Button
              variant="secondary"
              onClick={handleEvaluate}
              disabled={isEvaluating}
              className="gap-2 h-9"
            >
              {isEvaluating ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 text-yellow-500" />}
              {isEvaluating ? t("conv.evaluating") : t("conv.evaluateAndSummarize")}
            </Button>

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setIsViewDialogOpen(false)}>
                {t("common.close")}
              </Button>
              <Button onClick={handleSendReply} disabled={!replyMessage.trim()} className="gap-2">
                <Send className="h-4 w-4" />
                {t("conv.sendReply")}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Assign Agent Dialog */}
      <Dialog open={isAssignDialogOpen} onOpenChange={setIsAssignDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("conv.assign.title")}</DialogTitle>
            <DialogDescription>
              {t("conv.assign.subtitle")}
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            <Select value={selectedAgent} onValueChange={setSelectedAgent}>
              <SelectTrigger>
                <SelectValue placeholder={t("conv.assign.choose")} />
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
              {t("common.cancel")}
            </Button>
            <Button onClick={handleConfirmAssign} disabled={!selectedAgent}>
              {t("conv.assign.confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* حوار إدارة قوالب الردود (للمدير/المسؤول) */}
      <Dialog open={isTemplatesDialogOpen} onOpenChange={setIsTemplatesDialogOpen}>
        <DialogContent className="sm:max-w-[560px] max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>{t("conv.templatesManager.title")}</DialogTitle>
            <DialogDescription>
              {t("conv.templatesManager.hint")}
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 min-h-0 overflow-y-auto space-y-3 py-2">
            {editTemplates.map((tpl, idx) => (
              <div key={tpl.id} className="rounded-xl border border-border p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <Input
                    value={tpl.title}
                    onChange={e => setEditTemplates(prev => prev.map((t, i) => i === idx ? { ...t, title: e.target.value } : t))}
                    placeholder={t("conv.templatesManager.titlePlaceholder")}
                    className="h-9 font-bold"
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 shrink-0 text-negative hover:bg-negative/10"
                    aria-label={t("conv.templatesManager.deleteTemplate")}
                    onClick={() => setEditTemplates(prev => prev.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <Textarea
                  value={tpl.text}
                  onChange={e => setEditTemplates(prev => prev.map((t, i) => i === idx ? { ...t, text: e.target.value } : t))}
                  placeholder={t("conv.templatesManager.textPlaceholder")}
                  rows={2}
                  className="text-sm"
                />
              </div>
            ))}

            <Button
              variant="outline"
              className="w-full gap-2 border-dashed"
              onClick={() => setEditTemplates(prev => [...prev, { id: `tpl_${Date.now()}`, title: "", text: "" }])}
            >
              <Plus className="h-4 w-4" />
              {t("conv.templatesManager.addNew")}
            </Button>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setIsTemplatesDialogOpen(false)} disabled={savingTemplates}>
              {t("common.cancel")}
            </Button>
            <Button onClick={saveTemplates} disabled={savingTemplates} className="gap-2">
              {savingTemplates ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {t("conv.templatesManager.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
