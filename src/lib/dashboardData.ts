import { supabase } from "@/integrations/supabase/client";

/**
 * مصدر بيانات مشترك لمخططات لوحة التحكم والتحليلات.
 * يجلب المحادثات والرسائل مرة واحدة (كاش 60 ثانية) حتى لا يكرر كل مخطط استعلامه،
 * ويوفر دوال حساب مشتركة (الرضا، وقت أول استجابة، توزيع المشاعر).
 */

export interface ConvRow {
  id: string;
  created_at: string;
  sentiment: string | null;
  category: string | null;
  status: string;
  channel: string | null;
  metadata: Record<string, any> | null;
  overall_score: number | null;
  user_id: string | null;
}

export interface MsgRow {
  conversation_id: string;
  sender_type: string;
  sent_at: string;
}

const TTL_MS = 60_000;

let convCache: { at: number; promise: Promise<ConvRow[]> } | null = null;
let msgCache: { at: number; promise: Promise<MsgRow[]> } | null = null;

export function fetchConversations(force = false): Promise<ConvRow[]> {
  if (!force && convCache && Date.now() - convCache.at < TTL_MS) return convCache.promise;

  const promise = (async () => {
    const { data, error } = await supabase
      .from("conversations" as any)
      .select("id, created_at, sentiment, category, status, channel, metadata, overall_score, user_id")
      .order("created_at", { ascending: false })
      .limit(5000);
    if (error) throw error;
    return ((data as any[]) || []) as ConvRow[];
  })();

  convCache = { at: Date.now(), promise };
  promise.catch(() => { convCache = null; });
  return promise;
}

/** رسائل آخر 30 يوماً (تكفي لكل المخططات الزمنية القصيرة) */
export function fetchRecentMessages(force = false): Promise<MsgRow[]> {
  if (!force && msgCache && Date.now() - msgCache.at < TTL_MS) return msgCache.promise;

  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const promise = (async () => {
    const { data, error } = await supabase
      .from("conversation_messages" as any)
      .select("conversation_id, sender_type, sent_at")
      .gte("sent_at", since)
      .order("sent_at", { ascending: true })
      .limit(20000);
    if (error) throw error;
    return ((data as any[]) || []) as MsgRow[];
  })();

  msgCache = { at: Date.now(), promise };
  promise.catch(() => { msgCache = null; });
  return promise;
}

export function sentimentOf(c: ConvRow): "positive" | "neutral" | "negative" {
  const s = (c.sentiment || "neutral").toLowerCase();
  return s === "positive" || s === "negative" ? (s as any) : "neutral";
}

/**
 * نسبة الرضا (0-100) لمحادثة واحدة:
 * أولوية لتقييم العميل الحقيقي (csat_score من 1-5)، ثم تقدير الـ AI (overall_score من 0-5).
 * null إن لم يوجد أي تقييم.
 */
export function satisfactionPercent(c: ConvRow): number | null {
  const csat = c.metadata?.csat_score;
  if (typeof csat === "number" && csat >= 1 && csat <= 5) return csat * 20;
  if (typeof c.overall_score === "number" && c.overall_score > 0) return c.overall_score * 20;
  return null;
}

export interface ResponseGap {
  conversationId: string;
  /** وقت أول رسالة من العميل */
  customerAt: Date;
  /** الدقائق حتى أول رد (موظف أو بوت) */
  minutes: number;
}

/** وقت أول استجابة لكل محادثة: الفجوة بين أول رسالة عميل وأول رد بعدها */
export function computeResponseGaps(messages: MsgRow[]): ResponseGap[] {
  const byConv = new Map<string, MsgRow[]>();
  for (const m of messages) {
    const list = byConv.get(m.conversation_id);
    if (list) list.push(m);
    else byConv.set(m.conversation_id, [m]);
  }

  const gaps: ResponseGap[] = [];
  for (const [conversationId, list] of byConv) {
    list.sort((a, b) => new Date(a.sent_at).getTime() - new Date(b.sent_at).getTime());
    const first = list.find(m => m.sender_type === "customer");
    if (!first) continue;
    const firstTime = new Date(first.sent_at).getTime();
    const reply = list.find(m => m.sender_type !== "customer" && new Date(m.sent_at).getTime() >= firstTime);
    if (!reply) continue;
    const minutes = (new Date(reply.sent_at).getTime() - firstTime) / 60000;
    if (minutes >= 0 && minutes < 24 * 60) {
      gaps.push({ conversationId, customerAt: new Date(first.sent_at), minutes });
    }
  }
  return gaps;
}

export function average(values: number[]): number | null {
  if (!values.length) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/** تسمية القنوات بالعربية */
export function channelLabel(channel: string | null): string {
  const key = (channel || "").toLowerCase();
  const map: Record<string, string> = {
    whatsapp: "WhatsApp",
    messenger: "Messenger",
    facebook: "Facebook",
    web: "Conversation",
    chat: "Conversation",
    instagram: "Instagram",
  };
  return map[key] || channel || "Unspecified";
}

/** تسمية ساعة اليوم بالعربية: 6 ص، 12 م ... */
export function hourLabel(hour: number): string {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12} ${hour < 12 ? "AM" : "PM"}`;
}
