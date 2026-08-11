import { useState, useEffect, useCallback } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, RefreshCw, Pencil, Check, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface ScoreBreakdown {
  csat: number | null;
  agentRating: number | null;
  aiRating: number | null;
  slaCompliance: number | null;
  resolutionRate: number | null;
}

interface Review {
  id: string;
  overall_score: number | null;
  summary: string | null;
  strengths: string[] | null;
  improvements: string[] | null;
  status: "draft" | "reviewed" | "confirmed";
  period_start: string | null;
  period_end: string | null;
  score_breakdown: ScoreBreakdown | null;
}

interface EmployeeReviewHistoryProps {
  employeeId: string;
  /** أي تغيّر بالقيمة (مثلاً isLoading الموظف بالكرت الأب) يعيد جلب المراجعات — يفيد بعد توليد مراجعة جديدة */
  refreshSignal?: boolean;
  /** الموظف يشوف مراجعاته الخاصة بدون أزرار تعديل/تغيير حالة — التعديل صلاحية مدير فقط بالباك اند أصلاً */
  readOnly?: boolean;
}

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";
const BREAKDOWN_KEYS: (keyof ScoreBreakdown)[] = ["csat", "agentRating", "aiRating", "slaCompliance", "resolutionRate"];

const STATUS_STYLES: Record<string, string> = {
  draft: "bg-muted text-muted-foreground border-border",
  reviewed: "bg-secondary/10 text-secondary-foreground border-secondary/20",
  confirmed: "bg-positive/10 text-positive border-positive/20",
};

async function authHeaders(): Promise<Record<string, string> | null> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return null;
  return { Authorization: `Bearer ${session.access_token}`, 'ngrok-skip-browser-warning': 'true' };
}

function formatDate(d: string | null) {
  if (!d) return "-";
  return new Date(d).toLocaleDateString();
}

export function EmployeeReviewHistory({ employeeId, refreshSignal, readOnly = false }: EmployeeReviewHistoryProps) {
  const { t } = useTranslation();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftSummary, setDraftSummary] = useState("");
  const [draftStrengths, setDraftStrengths] = useState("");
  const [draftImprovements, setDraftImprovements] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchReviews = useCallback(async () => {
    setLoading(true);
    try {
      const headers = await authHeaders();
      if (!headers) { setLoading(false); return; }
      const res = await fetch(`${API_BASE}/api/employees/${employeeId}/reviews`, { headers });
      if (!res.ok) throw new Error(`API ${res.status}`);
      const { reviews: list } = await res.json();
      setReviews(list || []);
    } catch (err) {
      console.error("Fetch reviews error:", err);
    } finally {
      setLoading(false);
    }
  }, [employeeId]);

  useEffect(() => { fetchReviews(); }, [fetchReviews, refreshSignal]);

  const startEdit = (r: Review) => {
    setEditingId(r.id);
    setDraftSummary(r.summary || "");
    setDraftStrengths((r.strengths || []).join("\n"));
    setDraftImprovements((r.improvements || []).join("\n"));
  };

  const saveEdit = async (reviewId: string) => {
    setSaving(true);
    try {
      const headers = await authHeaders();
      if (!headers) throw new Error(t("eval.reviews.saveFailed"));

      const res = await fetch(`${API_BASE}/api/reviews/${reviewId}`, {
        method: 'PATCH',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          summary: draftSummary,
          strengths: draftStrengths.split("\n").map(s => s.trim()).filter(Boolean),
          improvements: draftImprovements.split("\n").map(s => s.trim()).filter(Boolean),
        }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || t("eval.reviews.saveFailed"));

      setReviews(prev => prev.map(r => r.id === reviewId ? result.review : r));
      setEditingId(null);
      toast.success(t("eval.reviews.saveSuccess"));
    } catch (err: any) {
      toast.error(err.message || t("eval.reviews.saveFailed"));
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (reviewId: string, status: string) => {
    const previous = reviews;
    setReviews(prev => prev.map(r => r.id === reviewId ? { ...r, status: status as Review["status"] } : r));
    try {
      const headers = await authHeaders();
      if (!headers) throw new Error(t("eval.reviews.saveFailed"));

      const res = await fetch(`${API_BASE}/api/reviews/${reviewId}`, {
        method: 'PATCH',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || t("eval.reviews.saveFailed"));
      setReviews(prev => prev.map(r => r.id === reviewId ? result.review : r));
    } catch (err: any) {
      setReviews(previous); // تراجع عن التحديث المتفائل لو فشل الحفظ فعلياً
      toast.error(err.message || t("eval.reviews.saveFailed"));
    }
  };

  const breakdownEntries = (b: ScoreBreakdown | null) => {
    if (!b) return [];
    return BREAKDOWN_KEYS
      .map(key => ({ key, value: b[key] }))
      .filter((e): e is { key: keyof ScoreBreakdown; value: number } => e.value !== null && e.value !== undefined);
  };

  return (
    <div className="rounded-2xl border border-border/50 overflow-hidden">
      <div className="flex items-center justify-between bg-muted/30 px-6 py-3 border-b border-border/50">
        <span className="font-bold text-sm">{t("eval.reviews.title")}</span>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={fetchReviews} disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
        </Button>
      </div>

      <div className="p-4 space-y-4">
        {loading && reviews.length === 0 && (
          <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
        )}

        {!loading && reviews.length === 0 && (
          <p className="text-center text-sm text-muted-foreground py-4">{t("eval.reviews.empty")}</p>
        )}

        {reviews.map((r) => {
          const isEditing = editingId === r.id;
          return (
            <div key={r.id} className="rounded-xl border border-border bg-background p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className={cn("text-xs", STATUS_STYLES[r.status])}>
                    {t(`eval.reviews.status.${r.status}`)}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {t("eval.reviews.period")}: {formatDate(r.period_start)} – {formatDate(r.period_end)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-primary">
                    {r.overall_score != null ? `${Number(r.overall_score).toFixed(1)}/10` : "-"}
                  </span>
                  {!readOnly && (
                    <Select value={r.status} onValueChange={(v) => changeStatus(r.id, v)}>
                      <SelectTrigger className="h-7 w-[120px] text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="draft">{t("eval.reviews.status.draft")}</SelectItem>
                        <SelectItem value="reviewed">{t("eval.reviews.status.reviewed")}</SelectItem>
                        <SelectItem value="confirmed">{t("eval.reviews.status.confirmed")}</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                </div>
              </div>

              {breakdownEntries(r.score_breakdown).length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {breakdownEntries(r.score_breakdown).map(({ key, value }) => (
                    <span key={key} className="rounded-full bg-muted px-2.5 py-1 text-[11px] text-muted-foreground">
                      {t(`eval.reviews.breakdown.${key}`)}: {Math.round(value)}%
                    </span>
                  ))}
                </div>
              )}

              {isEditing ? (
                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-bold text-muted-foreground mb-1 block">{t("eval.reviews.summaryLabel")}</label>
                    <Textarea
                      value={draftSummary}
                      onChange={(e) => setDraftSummary(e.target.value)}
                      placeholder={t("eval.reviews.summaryPlaceholder")}
                      rows={2}
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="text-xs font-bold text-muted-foreground mb-1 block">{t("eval.reviews.strengthsLabel")}</label>
                      <Textarea value={draftStrengths} onChange={(e) => setDraftStrengths(e.target.value)} rows={3} />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-muted-foreground mb-1 block">{t("eval.reviews.improvementsLabel")}</label>
                      <Textarea value={draftImprovements} onChange={(e) => setDraftImprovements(e.target.value)} rows={3} />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button size="sm" onClick={() => saveEdit(r.id)} disabled={saving} className="gap-1">
                      {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                      {t("eval.reviews.save")}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setEditingId(null)} disabled={saving} className="gap-1">
                      <X className="h-4 w-4" />
                      {t("eval.reviews.cancel")}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {r.summary && <p className="text-sm text-foreground/90">{r.summary}</p>}
                  {(r.strengths?.length || r.improvements?.length) ? (
                    <div className="grid gap-2 sm:grid-cols-2 text-xs">
                      {r.strengths?.length ? (
                        <ul className="list-disc pr-4 space-y-0.5 text-positive">
                          {r.strengths.map((s, i) => <li key={i}>{s}</li>)}
                        </ul>
                      ) : null}
                      {r.improvements?.length ? (
                        <ul className="list-disc pr-4 space-y-0.5 text-warning">
                          {r.improvements.map((s, i) => <li key={i}>{s}</li>)}
                        </ul>
                      ) : null}
                    </div>
                  ) : null}
                  {!readOnly && (
                    <Button variant="ghost" size="sm" onClick={() => startEdit(r)} className="gap-1 text-xs">
                      <Pencil className="h-3 w-3" />
                      {t("eval.reviews.edit")}
                    </Button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
