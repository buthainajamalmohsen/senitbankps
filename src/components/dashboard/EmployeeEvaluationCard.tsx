import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { ChevronDown, Star, MessageSquare, TrendingUp, TrendingDown, Sparkles, Loader2, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { EmployeeReviewHistory } from "./EmployeeReviewHistory";
import { EmployeeScoreHistoryChart } from "./EmployeeScoreHistoryChart";
import { authHeaders, mapRecentConversations, API_BASE, DEFAULT_PERIOD } from "@/hooks/useEmployeeEvaluations";

interface ChatMessage {
  content: string;
  sender_type: 'customer' | 'employee';
  sent_at: string;
}

interface MessageEvaluation {
  id: string;
  transcript?: ChatMessage[];
  customerMessage: string;
  employeeResponse: string;
  summary: string;
  score: number;
  sentiment: "positive" | "neutral" | "negative";
}

interface EmployeeEvaluationData {
  id: string;
  name: string;
  avatar?: string;
  department: string;
  overallScore: number | null;
  totalConversations: number;
  avgResponseTime: string;
  trend: number | null;
  messages: MessageEvaluation[];
  isLoading?: boolean;
  aiSummary?: string;
  strengths?: string[];
  improvements?: string[];
}

interface EmployeeEvaluationCardProps {
  employee: EmployeeEvaluationData;
  onEvaluateWithAI?: (employeeId: string) => void;
}

const getScoreColor = (score: number) => {
  if (score >= 8) return "text-positive";
  if (score >= 6) return "text-warning";
  return "text-negative";
};

const getScoreBgColor = (score: number) => {
  if (score >= 8) return "bg-positive";
  if (score >= 6) return "bg-warning";
  return "bg-negative";
};

const getSentimentBadge = (sentiment: "positive" | "neutral" | "negative", t: TFunction) => {
  const variants = {
    positive: "bg-positive/10 text-positive border-positive/20",
    neutral: "bg-secondary/10 text-secondary-foreground border-secondary/20",
    negative: "bg-negative/10 text-negative border-negative/20",
  };
  const labels = {
    positive: t("charts.positive"),
    neutral: t("charts.neutral"),
    negative: t("charts.negative"),
  };
  const label = labels[sentiment as keyof typeof labels] || t("charts.positive");
  const variant = variants[sentiment as keyof typeof variants] || "bg-positive/10 text-positive border-positive/20";

  return (
    <Badge variant="outline" className={cn("text-xs", variant)}>
      {label}
    </Badge>
  );
};

export function EmployeeEvaluationCard({ employee, onEvaluateWithAI }: EmployeeEvaluationCardProps) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<MessageEvaluation[]>(employee.messages || []);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messagesFetched, setMessagesFetched] = useState(false);

  // ترانسكريبت محادثات الموظف تقيل الحساب على الباك اند — نجلبه بشكل كسول فقط أول مرة
  // يفتح فيها المدير الكرت فعلياً، بدل ما نجلبه لكل الموظفين السبعة دفعة وحدة عند تحميل الصفحة
  useEffect(() => {
    if (!isOpen || messagesFetched || employee.totalConversations === 0) return;

    let cancelled = false;
    (async () => {
      setMessagesLoading(true);
      try {
        const headers = await authHeaders();
        if (!headers) return;
        const res = await fetch(`${API_BASE}/api/employees/${employee.id}/performance?period=${DEFAULT_PERIOD}`, { headers });
        if (!res.ok) throw new Error(`API ${res.status}`);
        const detail = await res.json();
        if (!cancelled) setMessages(mapRecentConversations(detail.recentConversations || []));
      } catch (err) {
        console.error("Fetch employee transcript error:", err);
      } finally {
        if (!cancelled) {
          setMessagesLoading(false);
          setMessagesFetched(true);
        }
      }
    })();

    return () => { cancelled = true; };
  }, [isOpen, messagesFetched, employee.id, employee.totalConversations]);

  return (
    <Card className="overflow-hidden border-border bg-card/50 backdrop-blur-sm">
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger asChild>
          <CardHeader className="cursor-pointer hover:bg-muted/50 transition-all duration-200 py-6 px-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-6">
                <Avatar className="h-14 w-14 border-2 border-primary/10">
                  <AvatarImage src={employee.avatar} />
                  <AvatarFallback className="bg-primary/5 text-primary text-xl font-bold">
                    {employee.name ? employee.name.slice(0, 2) : "???"}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <CardTitle className="text-xl font-bold tracking-tight">{employee.name}</CardTitle>
                  <p className="text-sm text-muted-foreground font-medium mt-0.5">{employee.department}</p>
                </div>
              </div>

              <div className="flex items-center gap-8">
                {/* Overall Score */}
                <div className="text-center px-4">
                  {employee.overallScore != null && !isNaN(Number(employee.overallScore)) ? (
                    // getScoreColor مبني على مقياس 0-10 (نفس المستخدم لسكور كل محادثة بالأسفل) —
                    // overallScore هون 0-100 (نفس مقياس صفحة "أداء الموظفين")، فنقسمه على 10 هون بس لتحديد اللون
                    <div className={cn("text-3xl font-extrabold flex items-baseline gap-0.5 justify-center", getScoreColor(Number(employee.overallScore) / 10))}>
                      {Math.round(Number(employee.overallScore))}
                      <span className="text-sm text-muted-foreground font-medium">%</span>
                    </div>
                  ) : (
                    <div className="text-lg font-bold text-muted-foreground">{t("perf.insufficientData")}</div>
                  )}
                  <p className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground mt-1">{t("eval.card.overallRating")}</p>
                </div>

                {/* Stats */}
                <div className="hidden lg:flex items-center gap-6 text-sm border-x border-border/50 px-8">
                  <div className="text-center">
                    <div className="font-bold text-lg">{employee.totalConversations}</div>
                    <p className="text-[10px] uppercase font-bold text-muted-foreground">{t("eval.card.conversation")}</p>
                  </div>
                  <div className="text-center">
                    <div className="font-bold text-lg">{employee.avgResponseTime}</div>
                    <p className="text-[10px] uppercase font-bold text-muted-foreground">{t("eval.card.responseTime")}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 pr-4">
                  {employee.trend !== null && (
                    <div className={cn(
                      "px-2 py-0.5 rounded-full flex items-center gap-1 text-xs font-bold",
                      employee.trend >= 0 ? "bg-positive/10 text-positive" : "bg-negative/10 text-negative"
                    )}>
                      {employee.trend >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                      {employee.trend >= 0 ? "+" : ""}{employee.trend}%
                    </div>
                  )}
                  <ChevronDown
                    className={cn(
                      "h-5 w-5 text-muted-foreground transition-transform duration-300",
                      isOpen && "rotate-180"
                    )}
                  />
                </div>
              </div>
            </div>
          </CardHeader>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <CardContent className="px-8 pb-8 pt-2">
            <div className="space-y-6">
              {/* AI Evaluate Button */}
              {onEvaluateWithAI && employee.totalConversations > 0 && (
                <div className="flex items-center justify-between pb-4 border-b border-border/50">
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-primary" />
                    <span className="text-sm font-bold text-foreground">{t("eval.card.documentedConvs")}</span>
                  </div>
                  <Button
                    variant="default"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEvaluateWithAI(employee.id);
                    }}
                    disabled={employee.isLoading}
                    className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-lg shadow-primary/20"
                  >
                    {employee.isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    {t("eval.card.runFullEval")}
                  </Button>
                </div>
              )}

              {/* AI Summary */}
              {employee.aiSummary && (
                <div className="rounded-2xl bg-primary/5 border border-primary/10 overflow-hidden">
                  <div className="bg-primary/10 px-6 py-3 flex items-center gap-3 border-b border-primary/10">
                    <Sparkles className="h-5 w-5 text-primary" />
                    <span className="font-bold text-primary tracking-tight">{t("eval.card.aiInsights")}</span>
                  </div>
                  <div className="p-6">
                    <p className="text-sm leading-relaxed text-foreground/90 font-medium mb-6">
                      {employee.aiSummary}
                    </p>

                    <div className="grid gap-6 sm:grid-cols-2">
                      {employee?.strengths && employee.strengths?.length > 0 && (
                        <div className="bg-positive/5 rounded-xl p-4 border border-positive/10">
                          <p className="text-xs font-black text-positive uppercase tracking-widest mb-3">{t("eval.card.strengths")}</p>
                          <ul className="space-y-2">
                            {employee.strengths?.map((s, i) => (
                              <li key={i} className="flex items-start gap-2 text-sm">
                                <Check className="h-4 w-4 text-positive mt-0.5 shrink-0" aria-hidden="true" />
                                <span>{s}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {employee?.improvements && employee.improvements?.length > 0 && (
                        <div className="bg-warning/5 rounded-xl p-4 border border-warning/10">
                          <p className="text-xs font-black text-warning uppercase tracking-widest mb-3">{t("eval.card.improvements")}</p>
                          <ul className="space-y-2">
                            {employee.improvements?.map((i, idx) => (
                              <li key={idx} className="flex items-start gap-2 text-sm">
                                <span className="text-warning mt-1">!</span>
                                <span>{i}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* سجل المراجعات الرسمية — draft/reviewed/confirmed، قابلة للتعديل والاعتماد */}
              <EmployeeScoreHistoryChart employeeId={employee.id} />

              <EmployeeReviewHistory employeeId={employee.id} refreshSignal={employee.isLoading} />

              {/* Messages / Conversations */}
              {messagesLoading ? (
                <div className="flex justify-center py-10">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : messages.length > 0 ? (
                <div className="space-y-4 max-h-[700px] overflow-y-auto pr-3 custom-scrollbar">
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className="rounded-2xl border border-border bg-muted/20 hover:bg-muted/30 transition-all duration-200 overflow-hidden"
                    >
                      <div className="p-6">
                        <div className="flex flex-col md:flex-row items-start justify-between gap-6">
                          <div className="flex-1 w-full space-y-4">
                            {/* Transcript / Complete Conversation View */}
                            <div className="space-y-3">
                              {msg.transcript && msg.transcript.length > 0 ? (
                                msg.transcript.map((chat, idx) => (
                                  <div
                                    key={idx}
                                    className={cn(
                                      "p-4 rounded-2xl text-sm max-w-[90%] md:max-w-[85%] shadow-sm",
                                      chat.sender_type === 'customer'
                                        ? "bg-slate-800 text-slate-100 mr-auto rounded-tl-none border border-slate-700"
                                        : "bg-primary/10 text-foreground ml-auto rounded-tr-none border border-primary/20"
                                    )}
                                  >
                                    <div className="flex justify-between items-center mb-1.5 gap-4">
                                      <span className="text-[10px] font-black uppercase tracking-widest opacity-60">
                                        {chat.sender_type === 'customer' ? t("eval.card.customer") : t("eval.card.serviceDept")}
                                      </span>
                                    </div>
                                    <p className="whitespace-pre-wrap leading-relaxed">{chat.content}</p>
                                  </div>
                                ))
                              ) : (
                                <div className="space-y-3">
                                  <div className="bg-slate-800 text-slate-100 p-4 rounded-2xl rounded-tl-none mr-auto max-w-[85%] border border-slate-700 shadow-sm">
                                    <span className="text-[10px] font-black uppercase tracking-widest opacity-60 block mb-1">{t("eval.card.customer")}</span>
                                    <p className="whitespace-pre-wrap text-sm">{msg.customerMessage}</p>
                                  </div>
                                  <div className="bg-primary/10 text-foreground p-4 rounded-2xl rounded-tr-none ml-auto max-w-[85%] border border-primary/20 shadow-sm">
                                    <span className="text-[10px] font-black uppercase tracking-widest opacity-60 block mb-1">{t("eval.card.serviceDept")}</span>
                                    <p className="whitespace-pre-wrap text-sm">{msg.employeeResponse}</p>
                                  </div>
                                </div>
                              )}
                            </div>

                            <div className="pt-4 border-t border-border/50 flex items-center gap-3">
                              <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                              <p className="text-[10px] uppercase font-black text-primary tracking-widest">{msg.summary}</p>
                            </div>
                          </div>

                          {/* Score & Sentiment Dashboard */}
                          <div className="flex md:flex-col items-center gap-4 bg-background px-6 py-4 rounded-2xl border border-border/50 min-w-[120px]">
                            <div
                              className={cn(
                                "flex h-16 w-16 items-center justify-center rounded-2xl text-white font-black text-xl shadow-lg transform rotate-3",
                                getScoreBgColor(msg.score)
                              )}
                            >
                              {msg.score}
                            </div>
                            <div className="flex flex-col items-center gap-2">
                              <div className="flex items-center gap-0.5">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <Star
                                    key={star}
                                    className={cn(
                                      "h-3 w-3",
                                      star <= Math.round(msg.score / 2)
                                        ? "fill-secondary text-secondary"
                                        : "text-muted"
                                    )}
                                  />
                                ))}
                              </div>
                              {getSentimentBadge(msg.sentiment, t)}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-16 bg-muted/10 rounded-2xl border border-dashed border-border">
                  <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-20" />
                  <p className="text-lg font-bold text-muted-foreground">{t("eval.card.noRecords")}</p>
                  <p className="text-sm text-muted-foreground/60 mt-1">{t("eval.card.noRecordsDesc")}</p>
                </div>
              )}
            </div>
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
}
