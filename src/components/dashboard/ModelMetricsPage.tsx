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

// ── بيانات تدريب AraBERT v2 الفعلية (مستخرجة من results_v2/checkpoint-268/trainer_state.json) ──
// v2 مدرّب على 1253 رسالة مولّدة بفئات النظام الـ14 — بلغ 89.9% دقة و0.90 F1 على بيانات التحقق.
const TRAINING_RUN = { steps: 268, epochs: 4, baseModel: "bert-base-arabertv02" };
const TRAIN_LOSS: { epoch: number; train?: number; eval?: number }[] = [
  { epoch: 0.37, train: 2.666 }, { epoch: 0.75, train: 2.3507 },
  { epoch: 1.0, eval: 1.7644 }, { epoch: 1.12, train: 1.9112 },
  { epoch: 1.49, train: 1.4397 }, { epoch: 1.87, train: 1.1304 },
  { epoch: 2.0, eval: 0.8184 }, { epoch: 2.24, train: 0.8523 },
  { epoch: 2.61, train: 0.6848 }, { epoch: 2.99, train: 0.5539 },
  { epoch: 3.0, eval: 0.524 }, { epoch: 3.36, train: 0.4599 },
  { epoch: 3.73, train: 0.3663 }, { epoch: 4.0, eval: 0.4564 },
];

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

/** نتائج التقييم الشامل على المجموعة الذهبية (يكتبها run_evaluation.cjs في system_settings) */
interface EvalResults {
  generated_at: string;
  gold_set_size: number;
  confidence_gate: number;
  classifier_accuracy: number;
  system_category_accuracy: number;
  sentiment_accuracy: number;
  bert_coverage: number;
  bert_precision_when_confident: number;
  per_category: Record<string, { n: number; system_accuracy: number; bert_accuracy: number }>;
}

type SentimentKey = "positive" | "neutral" | "negative";
const SENT_LABELS: Record<SentimentKey, string> = { positive: "Positive", neutral: "Neutral", negative: "Negative" };

/** تحويل تقييم CSAT إلى فئة مشاعر فعلية: 1–2 سلبي، 3 محايد، 4–5 إيجابي */
const csatToSentiment = (score: number): SentimentKey =>
  score <= 2 ? "negative" : score === 3 ? "neutral" : "positive";

export function ModelMetricsPage() {
  const [matrix, setMatrix] = useState<Record<SentimentKey, Record<SentimentKey, number>> | null>(null);
  const [ratedCount, setRatedCount] = useState(0);
  const [agreement, setAgreement] = useState<number | null>(null);
  const [botStats, setBotStats] = useState<{ up: number; down: number } | null>(null);
  const [evalData, setEvalData] = useState<EvalResults | null>(null);

  useEffect(() => {
    (async () => {
      try {
        // (0) نتائج التقييم الشامل على المجموعة الذهبية
        try {
          const { data: { session } } = await supabase.auth.getSession();
          const res = await fetch(`${API_URL}/api/model-metrics`, {
            headers: { Authorization: `Bearer ${session?.access_token}` },
          });
          if (res.ok) {
            const d = await res.json();
            if (d.evaluation) setEvalData(d.evaluation);
          }
        } catch { /* الخادم غير متاح — نكمل بباقي الأقسام */ }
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
          { name: "AraBERT v2", role: "Banking category classification", detail: `${TRAINING_RUN.baseModel} — fine-tuned on 1253 messages across the 14 system categories (validation accuracy 89.9%)`, icon: Brain },
          { name: "CAMeL-BERT DA", role: "Sentiment analysis", detail: "Tailored for Arabic dialects — understands Palestinian", icon: Sparkles },
          { name: "Gemini 2.0", role: "Media and generation", detail: "Voice transcription, OCR, suggested replies, automatic evaluation", icon: Info },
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
            <h3 className="font-bold">AraBERT v2 training loss curve</h3>
            <p className="text-xs text-muted-foreground mt-0.5" data-numeric>
              من سجل التدريب الفعلي — {TRAINING_RUN.steps.toLocaleString("en-US")} خطوة عبر {TRAINING_RUN.epochs} حقب
            </p>
          </div>
          <span className="rounded-full bg-positive/10 text-positive px-3 py-1 text-xs font-bold">
            Validation loss: 1.76 ← 0.46 | accuracy 89.9% | F1 0.90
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

      {/* ── التقييم الشامل على المجموعة الذهبية ── */}
      <div className="card-elevated rounded-2xl p-5">
        <div className="mb-4">
          <h3 className="font-bold">Comprehensive evaluation — the golden set</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {evalData
              ? <span data-numeric>{evalData.gold_set_size} رسالة مصنَّفة يدوياً مُرِّرت على سلسلة الإنتاج كاملة (المصنّف المحلي ← بوابة ثقة {Math.round(evalData.confidence_gate * 100)}% ← LLM)</span>
              : "Run run_evaluation.cjs to generate results — they will appear here automatically"}
          </p>
        </div>

        {evalData ? (
          <>
            <div className="grid gap-3 sm:grid-cols-4" data-numeric>
              {[
                { label: "Full system classification accuracy", value: evalData.system_category_accuracy, hint: "Classifier + confidence gate + LLM" },
                { label: "Classifier accuracy alone", value: evalData.classifier_accuracy, hint: "AraBERT v2 on all messages" },
                { label: "Sentiment analysis accuracy", value: evalData.sentiment_accuracy, hint: "Negative / Neutral / Positive" },
                { label: "Local classifier coverage", value: evalData.bert_coverage, hint: `Resolves with confidence ≥ ${Math.round(evalData.confidence_gate * 100)}% without an LLM` },
              ].map(t => (
                <div key={t.label} className="rounded-xl bg-muted/30 p-4 text-center">
                  <div className={`text-2xl font-black ${t.value >= 85 ? "text-positive" : t.value >= 65 ? "text-secondary-foreground" : "text-negative"}`}>
                    {t.value}%
                  </div>
                  <p className="mt-1 text-xs font-bold">{t.label}</p>
                  <p className="text-[10px] text-muted-foreground">{t.hint}</p>
                </div>
              ))}
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[420px] text-sm" data-numeric>
                <thead>
                  <tr className="text-xs text-muted-foreground">
                    <th className="p-2 text-right font-bold">Category</th>
                    <th className="p-2 font-bold">Number of messages</th>
                    <th className="p-2 font-bold">System accuracy</th>
                    <th className="p-2 font-bold">Classifier accuracy alone</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(evalData.per_category).map(([cat, s]) => (
                    <tr key={cat} className="border-t border-border text-center">
                      <td className="p-2 text-right font-medium">{cat}</td>
                      <td className="p-2">{s.n}</td>
                      <td className={`p-2 font-bold ${s.system_accuracy >= 85 ? "text-positive" : s.system_accuracy >= 65 ? "" : "text-negative"}`}>{s.system_accuracy}%</td>
                      <td className="p-2 text-muted-foreground">{s.bert_accuracy}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 text-[11px] text-muted-foreground" data-numeric>
                آخر تقييم: {new Date(evalData.generated_at).toLocaleString("ar")} — عندما يكون المصنّف واثقاً (≥{Math.round(evalData.confidence_gate * 100)}%) تبلغ دقته {evalData.bert_precision_when_confident}%، والرسائل الأقل ثقة تُحال للـ LLM.
              </p>
            </div>
          </>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-muted/20 p-6 text-center">
            <p className="text-sm font-medium">No evaluation results yet</p>
          </div>
        )}
      </div>

      {/* ── توافق المشاعر المتنبأة مع تقييمات العملاء الحقيقية ── */}
      <div className="card-elevated rounded-2xl p-5">
        <div className="mb-1 flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h3 className="font-bold">Model agreement with customer ratings</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Comparing CAMeL-BERT predicted sentiment with the actual customer rating after resolution (1–2 = negative, 3 = neutral, 4–5 = positive)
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
                  <th className="p-2 text-xs font-bold text-muted-foreground text-right">Model prediction ↓ / customer rating ←</th>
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
              A green diagonal = a prediction matching the customer's rating. The more ratings, the sharper the picture.
            </p>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-border bg-muted/20 p-6 text-center">
            <p className="text-sm font-medium">Not enough customer ratings yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Resolve conversations and wait for customer ratings (CSAT) — the matrix fills automatically and the model's accuracy is measured in the real world.
            </p>
          </div>
        )}
      </div>

      {/* ── جودة ردود المساعد الآلي ── */}
      <div className="card-elevated rounded-2xl p-5">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h3 className="font-bold">AI assistant reply quality</h3>
            <p className="text-xs text-muted-foreground mt-0.5">From staff ratings (👍/👎) on actual bot replies</p>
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
            <p className="text-xs text-muted-foreground">No ratings yet — rate the bot's replies from inside conversations</p>
          )}
        </div>
      </div>
    </div>
  );
}
