import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  BookOpen,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  Globe,
  FileText,
  Search,
  Loader2,
  Link2,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const CATEGORIES = [
  "مشاكل التطبيق", "تأخر التحويلات", "استفسارات الرصيد", "إعادة تعيين كلمة المرور",
  "مشاكل البطاقة", "رسوم غير متوقعة", "تحديث البيانات", "ATM", "خدمات إلكترونية",
  "شكاوى", "احتيال", "شركات", "استفسارات عامة",
];

interface KBEntry {
  id: string;
  title: string;
  answer: string;
  category?: string;
  keywords?: string[];
  source: string;
  source_url?: string;
  is_active: boolean;
}

const emptyForm = { title: "", answer: "", category: "استفسارات عامة", keywords: "", is_active: true };

export function KnowledgeBasePage() {
  const { t } = useTranslation();
  const [entries, setEntries] = useState<KBEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [token, setToken] = useState("");
  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState<"all" | "manual" | "web" | "external">("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<KBEntry | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [autoStart, setAutoStart] = useState(false);
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [linkForm, setLinkForm] = useState({ url: "", category: "استفسارات عامة" });
  const [ingestingLink, setIngestingLink] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.access_token) setToken(session.access_token);
    });
  }, []);

  const authHeaders = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  });

  const fetchEntries = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/api/knowledge`, { headers: authHeaders() });
      const data = await res.json();
      setEntries(data.entries || []);
    } catch {
      toast.error(t("kb.loadFailed"));
    } finally {
      setLoading(false);
    }
  };

  const fetchBotSetting = async () => {
    try {
      const res = await fetch(`${API_URL}/api/settings/bot`, { headers: authHeaders() });
      const data = await res.json();
      setAutoStart(!!data.enabled);
    } catch { /* ignore */ }
  };

  const toggleAutoStart = async (checked: boolean) => {
    setAutoStart(checked);
    try {
      const res = await fetch(`${API_URL}/api/settings/bot`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ enabled: checked }),
      });
      if (!res.ok) throw new Error();
      toast.success(checked ? t("kb.botAutoOn") : t("kb.botAutoOff"));
    } catch {
      toast.error(t("kb.updateSettingFailed"));
      setAutoStart(!checked);
    }
  };

  useEffect(() => {
    if (token) { fetchEntries(); fetchBotSetting(); }
  }, [token]);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (e: KBEntry) => {
    setEditing(e);
    setForm({
      title: e.title,
      answer: e.answer,
      category: e.category || "استفسارات عامة",
      keywords: (e.keywords || []).join(", "),
      is_active: e.is_active,
    });
    setDialogOpen(true);
  };

  const save = async () => {
    if (!form.title.trim() || !form.answer.trim()) {
      toast.error(t("kb.titleAnswerRequired"));
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        answer: form.answer.trim(),
        category: form.category,
        keywords: form.keywords.split(/[،,]/).map(k => k.trim()).filter(Boolean),
        is_active: form.is_active,
      };
      const url = editing ? `${API_URL}/api/knowledge/${editing.id}` : `${API_URL}/api/knowledge`;
      const res = await fetch(url, {
        method: editing ? "PUT" : "POST",
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error();
      toast.success(editing ? t("kb.entryUpdated") : t("kb.entryAdded"));
      setDialogOpen(false);
      fetchEntries();
    } catch {
      toast.error(t("kb.saveFailed"));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (e: KBEntry) => {
    if (!confirm(t("kb.confirmDelete", { title: e.title }))) return;
    try {
      const res = await fetch(`${API_URL}/api/knowledge/${e.id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error();
      toast.success(t("kb.deleted"));
      setEntries(prev => prev.filter(x => x.id !== e.id));
    } catch {
      toast.error(t("kb.deleteFailed"));
    }
  };

  const syncWebsite = async () => {
    setSyncing(true);
    try {
      const res = await fetch(`${API_URL}/api/knowledge/sync-website`, {
        method: "POST",
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok) throw new Error();
      toast.success(t("kb.syncSuccess", { chunks: data.totalChunks, pages: data.pages?.length || 0 }));
      fetchEntries();
    } catch {
      toast.error(t("kb.syncFailed"));
    } finally {
      setSyncing(false);
    }
  };

  const openAddLink = () => {
    setLinkForm({ url: "", category: "استفسارات عامة" });
    setLinkDialogOpen(true);
  };

  const ingestLink = async () => {
    const url = linkForm.url.trim();
    if (!url) { toast.error(t("kb.linkRequired")); return; }
    try {
      new URL(url);
    } catch {
      toast.error(t("kb.linkInvalid"));
      return;
    }
    setIngestingLink(true);
    try {
      const res = await fetch(`${API_URL}/api/knowledge/ingest-link`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ url, category: linkForm.category }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.status === "empty" ? t("kb.linkEmpty") : t("kb.linkFailed"));
        return;
      }
      toast.success(t("kb.linkAdded", { chunks: data.chunks }));
      setLinkDialogOpen(false);
      fetchEntries();
    } catch {
      toast.error(t("kb.linkFailed"));
    } finally {
      setIngestingLink(false);
    }
  };

  const filtered = entries.filter(e => {
    if (sourceFilter !== "all" && e.source !== sourceFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return e.title.toLowerCase().includes(q) || e.answer.toLowerCase().includes(q);
    }
    return true;
  });

  const manualCount = entries.filter(e => e.source === "manual").length;
  const webCount = entries.filter(e => e.source === "web").length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10">
            <BookOpen className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h2 className="text-xl font-bold">{t("kb.title")}</h2>
            <p className="text-sm text-muted-foreground">
              {t("kb.subtitle", { manual: manualCount, web: webCount })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={syncWebsite} disabled={syncing}>
            {syncing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            <span className="mr-1">{t("kb.syncWebsite")}</span>
          </Button>
          <Button variant="outline" onClick={openAddLink}>
            <Link2 className="h-4 w-4" />
            <span className="mr-1">{t("kb.addLink")}</span>
          </Button>
          <Button onClick={openAdd}>
            <Plus className="h-4 w-4" />
            <span className="mr-1">{t("kb.addEntry")}</span>
          </Button>
        </div>
      </div>

      {/* Global auto-start toggle */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="p-4 flex items-center justify-between gap-3">
          <div>
            <p className="font-semibold text-sm">{t("kb.autoTitle")}</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {t("kb.autoDesc")}
            </p>
          </div>
          <Switch checked={autoStart} onCheckedChange={toggleAutoStart} />
        </CardContent>
      </Card>

      {/* Bot reply feedback review (👍/👎 from agents) */}
      <BotFeedbackReview />

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t("kb.searchPlaceholder")}
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pr-9"
          />
        </div>
        <Select value={sourceFilter} onValueChange={(v: any) => setSourceFilter(v)}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("kb.allSources")}</SelectItem>
            <SelectItem value="manual">{t("kb.manualApproved")}</SelectItem>
            <SelectItem value="web">{t("kb.fromWebsite")}</SelectItem>
            <SelectItem value="external">{t("kb.fromExternalLink")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* List */}
      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            {t("kb.noEntries")}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {filtered.map(e => (
            <Card key={e.id} className={!e.is_active ? "opacity-60" : ""}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-1.5">
                      <h3 className="font-bold truncate">{e.title}</h3>
                      {e.source === "web" ? (
                        <Badge variant="secondary" className="gap-1 text-xs">
                          <Globe className="h-3 w-3" /> {t("kb.website")}
                        </Badge>
                      ) : e.source === "external" ? (
                        <Badge variant="secondary" className="gap-1 text-xs">
                          <Link2 className="h-3 w-3" /> {t("kb.externalLink")}
                        </Badge>
                      ) : (
                        <Badge className="gap-1 text-xs">
                          <FileText className="h-3 w-3" /> {t("kb.approved")}
                        </Badge>
                      )}
                      {e.category && <Badge variant="outline" className="text-xs">{e.category}</Badge>}
                      {!e.is_active && <Badge variant="destructive" className="text-xs">{t("kb.disabled")}</Badge>}
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2">{e.answer}</p>
                    {e.source_url && (
                      <a href={e.source_url} target="_blank" rel="noreferrer"
                        className="text-xs text-primary hover:underline mt-1 inline-block truncate max-w-full">
                        {e.source_url}
                      </a>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {e.source === "manual" && (
                      <Button variant="ghost" size="icon" onClick={() => openEdit(e)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" onClick={() => remove(e)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? t("kb.editEntry") : t("kb.addNewEntry")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1.5 block">{t("kb.formTitle")}</label>
              <Input
                value={form.title}
                onChange={e => setForm({ ...form, title: e.target.value })}
                placeholder={t("kb.titlePlaceholder")}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">{t("kb.formAnswer")}</label>
              <Textarea
                value={form.answer}
                onChange={e => setForm({ ...form, answer: e.target.value })}
                placeholder={t("kb.answerPlaceholder")}
                rows={5}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium mb-1.5 block">{t("kb.classification")}</label>
                <Select value={form.category} onValueChange={v => setForm({ ...form, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-end pb-1.5 gap-2">
                <Switch
                  checked={form.is_active}
                  onCheckedChange={v => setForm({ ...form, is_active: v })}
                />
                <span className="text-sm">{t("kb.enabled")}</span>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">{t("kb.keywords")}</label>
              <Input
                value={form.keywords}
                onChange={e => setForm({ ...form, keywords: e.target.value })}
                placeholder={t("kb.keywordsPlaceholder")}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>{t("kb.cancel")}</Button>
            <Button onClick={save} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {t("kb.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add external link dialog */}
      <Dialog open={linkDialogOpen} onOpenChange={setLinkDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("kb.addLinkTitle")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1.5 block">{t("kb.linkUrlLabel")}</label>
              <Input
                value={linkForm.url}
                onChange={e => setLinkForm({ ...linkForm, url: e.target.value })}
                placeholder={t("kb.linkUrlPlaceholder")}
                dir="ltr"
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">{t("kb.classification")}</label>
              <Select value={linkForm.category} onValueChange={v => setLinkForm({ ...linkForm, category: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <p className="text-xs text-muted-foreground">{t("kb.linkHint")}</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLinkDialogOpen(false)}>{t("kb.cancel")}</Button>
            <Button onClick={ingestLink} disabled={ingestingLink}>
              {ingestingLink && <Loader2 className="h-4 w-4 animate-spin" />}
              {t("kb.addLinkSubmit")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ──────────────────────────────────────────────────────────
   مراجعة تقييمات ردود البوت (👍/👎 من الموظفين)
   يعرض نسبة الردود المفيدة + الردود المرفوضة لتحسين قاعدة المعرفة
────────────────────────────────────────────────────────── */
interface DownvotedReply {
  messageId: string;
  content: string;
  customerName: string;
  conversationId: string;
  at: string;
}

function BotFeedbackReview() {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [upCount, setUpCount] = useState(0);
  const [downCount, setDownCount] = useState(0);
  const [downvoted, setDownvoted] = useState<DownvotedReply[]>([]);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        // المحادثات التي تحتوي تقييمات لردود البوت
        const { data: convs } = await supabase
          .from('conversations' as any)
          .select('id, customer_name, metadata')
          .not('metadata->bot_feedback', 'is', null)
          .limit(300);

        if (!convs?.length) { setLoading(false); return; }

        let ups = 0, downs = 0;
        const downEntries: { messageId: string; conversationId: string; customerName: string; at: string }[] = [];

        (convs as any[]).forEach(c => {
          Object.entries(c.metadata?.bot_feedback || {}).forEach(([msgId, fb]: [string, any]) => {
            if (fb?.vote === 'up') ups++;
            else if (fb?.vote === 'down') {
              downs++;
              downEntries.push({
                messageId: msgId,
                conversationId: c.id,
                customerName: c.customer_name || t('kb.customer'),
                at: fb.at || '',
              });
            }
          });
        });

        setUpCount(ups);
        setDownCount(downs);

        // جلب نصوص الردود المرفوضة (أحدث 20)
        const recent = downEntries
          .sort((a, b) => (b.at || '').localeCompare(a.at || ''))
          .slice(0, 20);

        if (recent.length) {
          const { data: msgs } = await supabase
            .from('conversation_messages' as any)
            .select('id, content')
            .in('id', recent.map(d => d.messageId));

          const contentMap: Record<string, string> = {};
          (msgs as any[] | null)?.forEach(m => { contentMap[m.id] = m.content; });

          setDownvoted(recent
            .filter(d => contentMap[d.messageId])
            .map(d => ({ ...d, content: contentMap[d.messageId] })));
        }
      } catch (e) {
        console.error('BotFeedbackReview error:', e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const total = upCount + downCount;
  if (loading || total === 0) return null; // لا نعرض القسم قبل وجود أي تقييم

  const helpfulPct = Math.round((upCount / total) * 100);

  return (
    <Card className={downCount > 0 ? "border-secondary/30" : "border-positive/30"}>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <p className="font-semibold text-sm">{t("kb.replyPerf")}</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {t("kb.replyPerfDesc", { count: total })}
            </p>
          </div>
          <div className="flex items-center gap-4" data-numeric>
            <span className={`text-2xl font-black ${helpfulPct >= 70 ? 'text-positive' : helpfulPct >= 40 ? 'text-secondary-foreground' : 'text-negative'}`}>
              {helpfulPct}%
            </span>
            <div className="text-xs text-muted-foreground">
              <div>👍 {t("kb.helpful", { count: upCount })}</div>
              <div>👎 {t("kb.needsWork", { count: downCount })}</div>
            </div>
          </div>
        </div>

        {downvoted.length > 0 && (
          <>
            <button
              onClick={() => setExpanded(v => !v)}
              className="text-xs font-bold text-primary hover:underline"
            >
              {expanded ? t("kb.hideRejected") : t("kb.viewRejected", { count: downvoted.length })}
            </button>

            {expanded && (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {downvoted.map(d => (
                  <button
                    key={d.messageId}
                    type="button"
                    onClick={() => window.dispatchEvent(new CustomEvent('navigate', {
                      detail: { tab: 'conversations', conversationId: d.conversationId },
                    }))}
                    className="w-full text-right rounded-lg border border-negative/20 bg-negative/5 p-3 transition-colors hover:bg-negative/10 hover:border-negative/40 cursor-pointer"
                    title={t("kb.openConv")}
                  >
                    <p className="text-sm leading-relaxed line-clamp-3">{d.content}</p>
                    <p className="mt-1.5 text-[11px] text-muted-foreground">
                      {t("kb.convWith", { name: d.customerName })}
                      {d.at && ` · ${new Date(d.at).toLocaleDateString('en-US')}`}
                      {t("kb.rejectedHint")}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
