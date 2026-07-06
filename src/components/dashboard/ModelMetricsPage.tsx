import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Brain, Sparkles, ThumbsUp, Info, CheckCircle2 } from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";

/**
 * صفحة مقاييس النماذج — شفافية أكاديمية كاملة:
 *  1) منحنى خسارة تدريب AraBERT (بيانات حقيقية من سجل التدريب trainer_state.json).
 *  2) توافق تنبؤات المشاعر مع تقييمات العملاء الفعلية (CSAT) — مصفوفة حية من قاعدة البيانات.
 *  3) جودة ردود المساعد الآلي من تقييمات الموظفين (👍/👎).
 */

// ── بيانات تدريب AraBERT الفعلية (مستخرجة من results/checkpoint-7425/trainer_state.json) ──
const TRAINING_RUN = { steps: 7425, epochs: 3, baseModel: "bert-base-arabertv02" };
const TRAIN_LOSS: { epoch: number; train?: number; eval?: number }[] = [
  { epoch: 0.2, train: 1.8314 }, { epoch: 0.4, train: 1.8144 }, { epoch: 0.61, train: 1.8163 },
  { epoch: 0.81, train: 1.8095 }, { epoch: 1.0, eval: 1.7972 }, { epoch: 1.01, train: 1.8156 },
  { epoch: 1.21, train: 1.8112 }, { epoch: 1.41, train: 1.809 }, { epoch: 1.62, train: 1.8082 },
  { epoch: 1.82, train: 1.8074 }, { epoch: 2.0, eval: 1.7966 }, { epoch: 2.02, train: 1.8076 },
  { epoch: 2.22, train: 1.8098 }, { epoch: 2.42, train: 1.8103 }, { epoch: 2.63, train: 1.8112 },
  { epoch: 3.0, eval: 1.7919 },
];

type SentimentKey = "positive" | "neutral" | "negative";
const SENT_LABELS: Record<SentimentKey, string> = { positive: "إيجابي", neutral: "محايد", negative: "سلبي" };

/** تحويل تقييم CSAT إلى فئة مشاعر فعلية: 1–2 سلبي، 3 محايد، 4–5 إيجابي */
const csatToSentiment = (score: number): SentimentKey =>
  score <= 2 ? "negative" : score === 3 ? "neutral" : "positive";

export function ModelMetricsPage() {
  const [matrix, setMatrix] = useState<Record<SentimentKey, Record<SentimentKey, number>> | null>(null);
  const [ratedCount, setRatedCount] = useState(0);
  const [agreement, setAgreement] = useState<number | null>(null);
  const [botStats, setBotStats] = useState<{ up: number; down: number } | null>(null);

  useEffect(() => {
    (async () => {
      try {
        // (1) توافق المشاعر مع CSAT
        const { data: rated } = await supabase
          .from("conversations" as any)
          .select("sentiment, metadata")
          .not("metadata->csat_score", "is", null)
          .limit(500);

        const m: Record<SentimentKey, Record<SentimentKey, number>> = {
          positive: { positive: 0, neutral: 0, negative: 0 },
          neutral: { positive: 0, neutral: 0, negative: 0 },
          negative: { positive: 0, neutral: 0, negative: 0 },
        };
        let total = 0, agree = 0;

        (rated as any[] | null)?.forEach(c => {
          const pred = (c.sentiment || "").toLowerCase() as SentimentKey;
          const score = c.metadata?.csat_score;
          if (!SENT_LABELS[pred] || typeof score !== "number") return;
          const actual = csatToSentiment(score);
          m[pred][actual]++;
          total++;
          if (pred === actual) agree++;
        });

        if (total > 0) {
          setMatrix(m);
          setRatedCount(total);
          setAgreement(Math.round((agree / total) * 100));
        }

        // (2) جودة ردود البوت
        const { data: fb } = await supabase
          .from("conversations" as any)
          .select("metadata")
          .not("metadata->bot_feedback", "is", null)
          .limit(300);

        let up = 0, down = 0;
        (fb as any[] | null)?.forEach(c => {
          Object.values(c.metadata?.bot_feedback || {}).forEach((v: any) => {
            if (v?.vote === "up") up++;
            else if (v?.vote === "down") down++;
          });
        });
        if (up + down > 0) setBotStats({ up, down });
      } catch (e) {
        console.error("ModelMetrics error:", e);
      }
    })();
  }, []);

  const botTotal = botStats ? botStats.up + botStats.down : 0;
  const botPct = botTotal ? Math.round((botStats!.up / botTotal) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* ── معلومات النماذج الثلاثة ── */}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { name: "AraBERT", role: "تصنيف الفئة المصرفية", detail: `${TRAINING_RUN.baseModel} — مضبوط محلياً على بيانات PIB`, icon: Brain },
          { name: "CAMeL-BERT DA", role: "تحليل المشاعر", detail: "مخصص للهجات العربية — يفهم الفلسطينية", icon: Sparkles },
          { name: "Gemini 2.0", role: "الوسائط والتوليد", detail: "تفريغ صوتي، OCR، ردود مقترحة، تقييم آلي", icon: Info },
        ].map(mdl => (
          <div key={mdl.name} className="card-elevated rounded-2xl p-5">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
              <mdl.icon className="h-5 w-5 text-primary" aria-hidden="true" />
            </div>
            <h4 className="font-bold">{mdl.name}</h4>
            <p className="text-sm text-primary font-medium">{mdl.role}</p>
            <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{mdl.detail}</p>
          </div>
        ))}
      </div>

      {/* ── منحنى خسارة تدريب AraBERT (بيانات حقيقية) ── */}
      <div className="card-elevated rounded-2xl p-5">
        <div className="mb-4 flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h3 className="font-bold">منحنى خسارة تدريب AraBERT</h3>
            <p className="text-xs text-muted-foreground mt-0.5" data-numeric>
              من سجل التدريب الفعلي — {TRAINING_RUN.steps.toLocaleString("ar-EG")} خطوة عبر {TRAINING_RUN.epochs} حقب
            </p>
          </div>
          <span className="rounded-full bg-positive/10 text-positive px-3 py-1 text-xs font-bold">
            خسارة التحقق تنخفض: 1.797 ← 1.792
          </span>
        </div>
        <div className="h-64" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={TRAIN_LOSS} margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="epoch" type="number" domain={[0, 3]} tickCount={7}
                stroke="hsl(var(--muted-foreground))" fontSize={11}
                label={{ value: "Epoch", position: "insideBottom", offset: -2, fontSize: 11 }} />
              <YAxis domain={["dataMin - 0.005", "dataMax + 0.005"]} stroke="hsl(var(--muted-foreground))" fontSize={11} width={50} />
              <Tooltip contentStyle={{
                background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))",
                borderRadius: "var(--radius)", color: "hsl(var(--popover-foreground))", fontSize: 12,
              }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line name="Train loss" type="monotone" dataKey="train" stroke="hsl(var(--chart-1))" strokeWidth={2} dot={{ r: 2.5 }} connectNulls />
              <Line name="Eval loss" type="monotone" dataKey="eval" stroke="hsl(var(--chart-2))" strokeWidth={2.5} dot={{ r: 4 }} connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ── توافق المشاعر المتنبأة مع تقييمات العملاء الحقيقية ── */}
      <div className="card-elevated rounded-2xl p-5">
        <div className="mb-1 flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h3 className="font-bold">توافق النموذج مع تقييمات العملاء</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              مقارنة مشاعر CAMeL-BERT المتنبأة بتقييم العميل الفعلي بعد الحل (1–2 = سلبي، 3 = محايد، 4–5 = إيجابي)
            </p>
          </div>
          {agreement !== null && (
            <div className="text-center" data-numeric>
              <span className={`text-3xl font-black ${agreement >= 70 ? "text-positive" : agreement >= 50 ? "text-secondary-foreground" : "text-negative"}`}>
                {agreement}%
              </span>
              <p className="text-[11px] text-muted-foreground">نسبة التوافق ({ratedCount} محادثة مقيَّمة)</p>
            </div>
          )}
        </div>

        {matrix ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[420px] text-center text-sm" data-numeric>
              <thead>
                <tr>
                  <th className="p-2 text-xs font-bold text-muted-foreground text-right">تنبؤ النموذج ↓ / تقييم العميل ←</th>
                  {(Object.keys(SENT_LABELS) as SentimentKey[]).map(k => (
                    <th key={k} className="p-2 text-xs font-bold">{SENT_LABELS[k]}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(Object.keys(SENT_LABELS) as SentimentKey[]).map(pred => (
                  <tr key={pred}>
                    <td className="p-2 text-xs font-bold text-right text-muted-foreground">{SENT_LABELS[pred]}</td>
                    {(Object.keys(SENT_LABELS) as SentimentKey[]).map(actual => {
                      const v = matrix[pred][actual];
                      const isDiagonal = pred === actual;
                      return (
                        <td key={actual} className="p-1.5">
                          <div className={`rounded-lg py-2.5 font-bold ${
                            v === 0 ? "bg-muted/40 text-muted-foreground/50"
                            : isDiagonal ? "bg-positive/15 text-positive"
                            : "bg-negative/10 text-negative"
                          }`}>
                            {v}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-[11px] text-muted-foreground">
              القطر الأخضر = تنبؤ مطابق لتقييم العميل. كلما زادت التقييمات، صارت الصورة أدق.
            </p>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-border bg-muted/20 p-6 text-center">
            <p className="text-sm font-medium">لا توجد تقييمات عملاء كافية بعد</p>
            <p className="mt-1 text-xs text-muted-foreground">
              حلّ محادثات وانتظر تقييمات العملاء (CSAT) — ستمتلئ المصفوفة تلقائياً وتُقاس دقة النموذج على أرض الواقع.
            </p>
          </div>
        )}
      </div>

      {/* ── جودة ردود المساعد الآلي ── */}
      <div className="card-elevated rounded-2xl p-5">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h3 className="font-bold">جودة ردود المساعد الآلي</h3>
            <p className="text-xs text-muted-foreground mt-0.5">من تقييمات الموظفين (👍/👎) على ردود البوت الفعلية</p>
          </div>
          {botStats ? (
            <div className="flex items-center gap-4" data-numeric>
              <span className={`text-3xl font-black ${botPct >= 70 ? "text-positive" : botPct >= 40 ? "text-secondary-foreground" : "text-negative"}`}>
                {botPct}%
              </span>
              <div className="text-xs text-muted-foreground">
                <div className="flex items-center gap-1"><ThumbsUp className="h-3 w-3 text-positive" aria-hidden="true" /> {botStats.up} مفيد</div>
                <div className="flex items-center gap-1"><CheckCircle2 className="h-3 w-3" aria-hidden="true" /> من أصل {botTotal} تقييم</div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">لا تقييمات بعد — قيّم ردود البوت من داخل المحادثات</p>
          )}
        </div>
      </div>
    </div>
  );
}
