import { useState, useEffect } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";

interface HistoryPoint {
  periodEnd: string;
  score: number | null;
  totalConversations: number;
}

interface EmployeeScoreHistoryChartProps {
  employeeId: string;
}

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

export function EmployeeScoreHistoryChart({ employeeId }: EmployeeScoreHistoryChartProps) {
  const { t } = useTranslation();
  const [points, setPoints] = useState<HistoryPoint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      setLoading(true);
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) { setLoading(false); return; }

        const res = await fetch(`${API_BASE}/api/employees/${employeeId}/performance/history`, {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            'ngrok-skip-browser-warning': 'true',
          },
        });
        if (!res.ok) throw new Error(`API ${res.status}`);
        const { history } = await res.json();
        setPoints(history || []);
      } catch (err) {
        console.error("Score history fetch error:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, [employeeId]);

  const hasAnyData = points.some(p => p.score !== null);

  return (
    <div className="rounded-2xl border border-border/50 overflow-hidden">
      <div className="bg-muted/30 px-6 py-3 border-b border-border/50">
        <span className="font-bold text-sm">{t("eval.history.title")}</span>
      </div>
      <div className="p-4">
        {loading ? (
          <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
        ) : !hasAnyData ? (
          <p className="text-center text-sm text-muted-foreground py-6">{t("eval.history.empty")}</p>
        ) : (
          // recharts ما بيدعم RTL — dir="ltr" هون بس (نفس إصلاح مخطط أداء الموظفين)
          <div className="h-[180px] w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={points} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="periodEnd" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                  formatter={(value: number | null) => [value === null ? t("perf.insufficientData") : `${value}%`, t("perf.ratingLabel")]}
                />
                <Line type="monotone" dataKey="score" stroke="hsl(var(--primary))" strokeWidth={2} connectNulls={false} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
