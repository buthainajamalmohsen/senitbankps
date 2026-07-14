import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Sparkles, RefreshCw, TrendingDown, CheckCircle2, MessageSquare, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";

interface DailySummary {
  date: string;
  // "today" = ملخص فوري لليوم الجاري (زر تحديث)، غيابها/"yesterday" = توليدة منتصف الليل
  period?: "today" | "yesterday";
  narrative: string;
  total_conversations: number;
  negative_count: number;
  negative_rate: number;
  resolved_count: number;
  csat_avg: number | null;
  top_categories?: { name: string; count: number }[];
}

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

/**
 * بطاقة «الملخص اليومي الذكي» — تظهر للمدير/المسؤول فقط.
 * تعرض سرد الذكاء الاصطناعي لأداء أمس + أرقاماً مفتاحية، مع زر توليد فوري.
 */
export function DailySummaryCard() {
  const { t } = useTranslation();
  const { role } = useAuth();
  const [summary, setSummary] = useState<DailySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const isManager = role === "manager" || role === "admin";

  useEffect(() => {
    if (!isManager) { setLoading(false); return; }
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const res = await fetch(`${API_URL}/api/daily-summary`, {
          headers: { Authorization: `Bearer ${session?.access_token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setSummary(data.summary);
        }
      } catch { /* silent */ } finally {
        setLoading(false);
      }
    })();
  }, [isManager]);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(`${API_URL}/api/daily-summary/generate`, {
        method: "POST",
        headers: { Authorization: `Bearer ${session?.access_token}` },
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setSummary(data.summary);
      toast.success(t("dailySummary.generated"));
    } catch {
      toast.error(t("dailySummary.generateFailed"));
    } finally {
      setGenerating(false);
    }
  };

  if (!isManager || loading) return null;

  // لا ملخص بعد → دعوة لطيفة للتوليد بدل بطاقة فارغة
  if (!summary) {
    return (
      <div className="card-elevated flex flex-col items-start gap-3 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
            <Sparkles className="h-5 w-5 text-primary" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm font-bold">{t("dailySummary.title")}</h3>
            <p className="text-xs text-muted-foreground">{t("dailySummary.noSummary")}</p>
          </div>
        </div>
        <Button size="sm" variant="outline" onClick={handleGenerate} disabled={generating} className="gap-2">
          {generating ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
          {t("dailySummary.generateNow")}
        </Button>
      </div>
    );
  }

  // ملخصات قديمة (قبل ترقية الخدمة) قد تكون بلا narrative — نتعامل معها بأمان
  const narrative = typeof summary.narrative === "string" ? summary.narrative : "";
  const recommendation = narrative.match(/التوصية:.*/)?.[0];
  const body = recommendation ? narrative.replace(recommendation, "").trim() : narrative;

  return (
    <div className="card-elevated overflow-hidden rounded-2xl">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-border bg-gradient-to-l from-primary/5 to-transparent px-5 py-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
            <Sparkles className="h-4.5 w-4.5 text-primary" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm font-bold">{t("dailySummary.title")}</h3>
            <p className="text-[11px] text-muted-foreground" data-numeric>
              {summary.period === "today"
                ? t("dailySummary.todaySoFar", { date: summary.date })
                : t("dailySummary.forDay", { date: summary.date })}
            </p>
          </div>
        </div>
        <Button size="sm" variant="ghost" onClick={handleGenerate} disabled={generating}
          className="gap-1.5 text-xs text-muted-foreground hover:text-primary" title={t("dailySummary.regenerate")}>
          <RefreshCw className={`h-3.5 w-3.5 ${generating ? "animate-spin" : ""}`} />
          {t("dailySummary.refresh")}
        </Button>
      </div>

      <div className="space-y-4 p-5">
        {/* AI narrative — قد يغيب في السجلات القديمة */}
        {body && <p className="text-sm leading-relaxed whitespace-pre-wrap">{body}</p>}
        {!body && (
          <p className="text-xs text-muted-foreground">
            {t("dailySummary.oldSummary")}
          </p>
        )}

        {recommendation && (
          <p className="rounded-xl border border-secondary/30 bg-secondary/10 px-4 py-2.5 text-sm font-medium leading-relaxed">
            💡 {recommendation}
          </p>
        )}

        {/* Key numbers */}
        <div className="flex flex-wrap gap-2 border-t border-border pt-3" data-numeric>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-bold">
            <MessageSquare className="h-3 w-3 text-primary" aria-hidden="true" />
            {summary.total_conversations} {t("dailySummary.convUnit")}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-negative/10 px-3 py-1 text-xs font-bold text-negative">
            <TrendingDown className="h-3 w-3" aria-hidden="true" />
            {summary.negative_rate}% {t("dailySummary.negativeUnit")}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-positive/10 px-3 py-1 text-xs font-bold text-positive">
            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
            {summary.resolved_count} {t("dailySummary.resolvedUnit")}
          </span>
          {typeof summary.csat_avg === "number" && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary/15 px-3 py-1 text-xs font-bold">
              <Star className="h-3 w-3 fill-current text-secondary" aria-hidden="true" />
              {summary.csat_avg}/5 {t("dailySummary.csatUnit")}
            </span>
          )}
          {summary.top_categories?.slice(0, 2).map(c => (
            <span key={c.name} className="inline-flex items-center rounded-full border border-border px-3 py-1 text-xs font-medium text-muted-foreground">
              {c.name} ({c.count})
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
