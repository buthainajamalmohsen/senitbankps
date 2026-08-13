import { useState, useEffect } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Loader2, MessageSquare, TrendingUp, TrendingDown, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { authHeaders, mapRecentConversations, API_BASE, DEFAULT_PERIOD } from "@/hooks/useEmployeeEvaluations";
import { EmployeeScoreHistoryChart } from "./EmployeeScoreHistoryChart";
import { EmployeeReviewHistory } from "./EmployeeReviewHistory";

interface Breakdown {
  csat: number | null;
  agentRating: number | null;
  aiRating: number | null;
  slaCompliance: number | null;
  resolutionRate: number | null;
}

interface Scorecard {
  score: number | null;
  reliable: boolean;
  totalConversations: number;
  trend: number | null;
  breakdown: Breakdown;
}

interface ConversationEval {
  id: string;
  transcript?: { content: string; sender_type: "customer" | "employee"; sent_at: string }[];
  customerMessage: string;
  employeeResponse: string;
  summary: string;
}

const BREAKDOWN_KEYS: (keyof Breakdown)[] = ["csat", "agentRating", "aiRating", "slaCompliance", "resolutionRate"];

interface EmployeeDetailDrawerProps {
  employeeId: string | null;
  employeeName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EmployeeDetailDrawer({ employeeId, employeeName, open, onOpenChange }: EmployeeDetailDrawerProps) {
  const { t } = useTranslation();
  const [scorecard, setScorecard] = useState<Scorecard | null>(null);
  const [conversations, setConversations] = useState<ConversationEval[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [reviewRefresh, setReviewRefresh] = useState(false);

  useEffect(() => {
    if (!open || !employeeId) return;

    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const headers = await authHeaders();
        if (!headers) return;
        const res = await fetch(`${API_BASE}/api/employees/${employeeId}/performance?period=${DEFAULT_PERIOD}`, { headers });
        if (!res.ok) throw new Error(`API ${res.status}`);
        const detail = await res.json();
        if (cancelled) return;
        setScorecard(detail.scorecard || null);
        setConversations(mapRecentConversations(detail.recentConversations || []));
      } catch (err) {
        console.error("Employee detail fetch error:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [open, employeeId]);

  const handleGenerateReview = async () => {
    if (!employeeId) return;
    setGenerating(true);
    try {
      const headers = await authHeaders();
      if (!headers) throw new Error("لا توجد جلسة نشطة");

      const res = await fetch(`${API_BASE}/api/employees/${employeeId}/reviews`, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ period: DEFAULT_PERIOD }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "فشل توليد المراجعة");

      toast.success(`تم توليد مراجعة أداء رسمية لـ ${employeeName} (${result.review?.overall_score?.toFixed?.(1) ?? "-"}/10)`);
      setReviewRefresh((v) => !v);
    } catch (err: any) {
      console.error("Generate review error:", err);
      toast.error(`فشل توليد المراجعة: ${err.message}`);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader className="text-right">
          <SheetTitle>{employeeName}</SheetTitle>
          <SheetDescription>{t("perf.detail.subtitle")}</SheetDescription>
        </SheetHeader>

        {loading && !scorecard ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            {scorecard && (
              <div className="flex items-center justify-between rounded-2xl border border-border bg-muted/20 p-4">
                <div className="text-right">
                  <p className={cn("text-3xl font-extrabold", scorecard.score === null ? "text-muted-foreground" : "text-positive")}>
                    {scorecard.score === null ? t("perf.insufficientData") : `${scorecard.score}%`}
                  </p>
                  <p className="text-xs text-muted-foreground">{t("perf.avgPerformance")}</p>
                </div>
                {scorecard.trend !== null && (
                  <span
                    className={cn(
                      "flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold",
                      scorecard.trend >= 0 ? "bg-positive/10 text-positive" : "bg-negative/10 text-negative"
                    )}
                  >
                    {scorecard.trend >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                    {scorecard.trend >= 0 ? "+" : ""}{scorecard.trend}%
                  </span>
                )}
              </div>
            )}

            {scorecard?.breakdown && (
              <div className="rounded-2xl border border-border/50 overflow-hidden">
                <div className="bg-muted/30 px-6 py-3 border-b border-border/50">
                  <span className="font-bold text-sm">{t("perf.detail.breakdownTitle")}</span>
                </div>
                <div className="flex flex-wrap gap-1.5 p-4">
                  {BREAKDOWN_KEYS.map((key) => {
                    const value = scorecard.breakdown[key];
                    if (value === null || value === undefined) return null;
                    const display = key === "csat" || key === "agentRating" || key === "aiRating"
                      ? `${value.toFixed(1)}/5`
                      : `${Math.round(value)}%`;
                    return (
                      <span key={key} className="rounded-full bg-muted px-2.5 py-1 text-[11px] text-muted-foreground">
                        {t(`eval.reviews.breakdown.${key}`)}: {display}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {employeeId && <EmployeeScoreHistoryChart employeeId={employeeId} />}

            {scorecard && scorecard.totalConversations > 0 && (
              <div className="flex items-center justify-between rounded-2xl border border-primary/10 bg-primary/5 px-4 py-3">
                <span className="text-xs font-bold text-muted-foreground">{t("eval.card.documentedConvs")}</span>
                <Button size="sm" onClick={handleGenerateReview} disabled={generating} className="gap-2">
                  {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  {t("eval.card.runFullEval")}
                </Button>
              </div>
            )}

            {employeeId && <EmployeeReviewHistory employeeId={employeeId} refreshSignal={reviewRefresh} />}

            <div className="rounded-2xl border border-border/50 overflow-hidden">
              <div className="bg-muted/30 px-6 py-3 border-b border-border/50">
                <span className="font-bold text-sm">{t("perf.detail.conversationsTitle")}</span>
              </div>
              <div className="p-4">
                {conversations.length === 0 ? (
                  <div className="text-center py-10">
                    <MessageSquare className="h-8 w-8 mx-auto mb-3 opacity-20" />
                    <p className="text-sm text-muted-foreground">{t("eval.card.noRecords")}</p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                    {conversations.map((msg) => (
                      <div key={msg.id} className="rounded-xl border border-border bg-muted/10 p-3 space-y-2">
                        {msg.transcript && msg.transcript.length > 0 ? (
                          msg.transcript.map((chat, idx) => (
                            <div
                              key={idx}
                              className={cn(
                                "p-2.5 rounded-xl text-xs max-w-[85%]",
                                chat.sender_type === "customer"
                                  ? "bg-slate-800 text-slate-100 mr-auto rounded-tl-none"
                                  : "bg-primary/10 text-foreground ml-auto rounded-tr-none"
                              )}
                            >
                              <p className="whitespace-pre-wrap leading-relaxed">{chat.content}</p>
                            </div>
                          ))
                        ) : (
                          <>
                            <div className="bg-slate-800 text-slate-100 p-2.5 rounded-xl rounded-tl-none mr-auto max-w-[85%] text-xs">
                              {msg.customerMessage}
                            </div>
                            <div className="bg-primary/10 text-foreground p-2.5 rounded-xl rounded-tr-none ml-auto max-w-[85%] text-xs">
                              {msg.employeeResponse}
                            </div>
                          </>
                        )}
                        <p className="text-[10px] uppercase font-bold text-primary tracking-widest pt-1">{msg.summary}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
