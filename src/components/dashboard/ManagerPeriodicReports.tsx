import { useState, useEffect } from "react";
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    BarChart,
    Bar,
    Legend
} from "recharts";
import {
    Calendar,
    ChevronDown,
    BarChart3,
    TrendingUp,
    FileBox,
    Download,
    Loader2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useTranslation } from "react-i18next";

const periodKeys: { id: string; key: string }[] = [
    { id: 'daily', key: 'reports.periodDaily' },
    { id: 'weekly', key: 'reports.periodWeekly' },
    { id: 'monthly', key: 'reports.periodMonthly' },
    { id: 'quarterly', key: 'reports.periodQuarterly' },
    { id: 'yearly', key: 'reports.periodYearly' },
    { id: 'custom', key: 'reports.periodCustom' },
];

// Format YYYY-MM-DD to a short readable label in the active locale
const formatLabel = (label: string, locale = 'en-US'): string => {
    // If it's an ISO date (e.g 2026-02-28)
    if (/^\d{4}-\d{2}-\d{2}$/.test(label)) {
        const d = new Date(label);
        return d.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
    }
    return label;
};

export function ManagerPeriodicReports() {
    const { t, i18n } = useTranslation();
    const locale = i18n.language === 'ar' ? 'ar' : 'en-US';
    const fmt = (label: string) => formatLabel(label, locale);
    const [selectedPeriod, setSelectedPeriod] = useState('monthly');
    const [startDate, setStartDate] = useState(() => {
        const d = new Date();
        d.setDate(d.getDate() - 7);
        return d.toISOString().split('T')[0];
    });
    const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);
    const [data, setData] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchReport();
    }, [selectedPeriod, startDate, endDate]);

    const fetchReport = async () => {
        setLoading(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) {
                console.error("No active session to fetch reports!");
                setLoading(false);
                return;
            }

            let url = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/analytics/reports?period=${selectedPeriod}`;
            if (selectedPeriod === 'custom') {
                url += `&startDate=${startDate}&endDate=${endDate}`;
            }

            const response = await fetch(url, {
                headers: {
                    'Authorization': `Bearer ${session.access_token}`,
                    'ngrok-skip-browser-warning': 'true',
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                console.error("API Error:", response.status);
            }

            const result = await response.json();
            if (result.success) {
                setData(result.data);
            }
        } catch (err) {
            console.error("Report Load Error:", err);
        } finally {
            setLoading(false);
        }
    };

    const totalConvs = data.reduce((acc, curr) => acc + curr.total, 0);
    const totalPositive = data.reduce((acc, curr) => acc + curr.positive, 0);
    const totalNegative = data.reduce((acc, curr) => acc + curr.negative, 0);

    // Calculate REAL positivity rate
    const positivityRate = totalConvs > 0
        ? Math.round((totalPositive / totalConvs) * 100)
        : 0;

    // Calculate trend (improvement/decline)
    const lastTwo = data.slice(-2);
    let trendValue = 0;
    if (lastTwo.length === 2) {
        if (lastTwo[0].total === 0) {
            trendValue = lastTwo[1].total > 0 ? 100 : 0; // Cap it if starting from zero
        } else {
            trendValue = ((lastTwo[1].total - lastTwo[0].total) / lastTwo[0].total) * 100;
        }
    }

    const handleExportCSV = () => {
        if (data.length === 0) return;

        let csvContent = "\uFEFF"; // BOM for Excel Arabic support
        csvContent += "Period,Total,Positive,Neutral,Negative\n";

        data.forEach(row => {
            csvContent += `${row.label},${row.total},${row.positive},${row.neutral},${row.negative}\n`;
        });

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", `SentiBank_Report_${selectedPeriod}_${new Date().toLocaleDateString('en-US')}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="rounded-lg border border-border bg-card shadow-card">
            <div className="flex items-center justify-between border-b border-border p-5">
                <div className="text-right">
                    <h3 className="text-lg font-bold flex items-center gap-2 justify-end">
                        {t("reports.title")} <FileBox className="h-5 w-5 text-primary" />
                    </h3>
                    <p className="text-sm text-muted-foreground">
                        {t("reports.subtitle")}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 justify-end">
                    {selectedPeriod === 'custom' && (
                        <div className="flex items-center gap-2">
                            <input
                                type="date"
                                className="rounded-md border border-border bg-background p-2 text-sm"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                            />
                            <span className="text-sm">{t("reports.to")}</span>
                            <input
                                type="date"
                                className="rounded-md border border-border bg-background p-2 text-sm"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                            />
                        </div>
                    )}
                    <select
                        className="rounded-md border border-border bg-background p-2 text-sm"
                        value={selectedPeriod}
                        onChange={(e) => setSelectedPeriod(e.target.value)}
                    >
                        {periodKeys.map(p => (
                            <option key={p.id} value={p.id}>{t(p.key)}</option>
                        ))}
                    </select>
                </div>
            </div>

            <div className="grid gap-4 p-5 md:grid-cols-3">
                <div className="rounded-lg bg-primary/5 p-4 border border-primary/10">
                    <p className="text-xs text-muted-foreground">{t("reports.totalConvs")}</p>
                    <div className="flex items-center justify-between mt-1">
                        <h4 className="text-2xl font-bold">{totalConvs}</h4>
                        <BarChart3 className="h-8 w-8 text-primary opacity-50" />
                    </div>
                </div>

                <div className="rounded-lg bg-orange-500/5 p-4 border border-orange-500/10">
                    <p className="text-xs text-muted-foreground">{t("reports.change")}</p>
                    <div className="flex items-center justify-between mt-1">
                        <h4 className={cn("text-2xl font-bold", trendValue >= 0 ? "text-green-600" : "text-orange-600")}>
                            {trendValue >= 0 ? "+" : ""}{trendValue.toFixed(1)}%
                        </h4>
                        <TrendingUp className={cn("h-8 w-8 opacity-50", trendValue >= 0 ? "text-green-500" : "text-orange-500")} />
                    </div>
                </div>

                <div className="rounded-lg bg-green-500/5 p-4 border border-green-500/10">
                    <p className="text-xs text-muted-foreground">{t("reports.positivityRate")}</p>
                    <div className="flex items-center justify-between mt-1">
                        <h4 className="text-2xl font-bold text-green-600">{positivityRate}%</h4>
                        <TrendingUp className="h-8 w-8 text-green-600 opacity-50" />
                    </div>
                </div>
            </div>

            <div className="p-5">
                {loading ? (
                    <div className="flex h-[300px] items-center justify-center">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    </div>
                ) : (
                    <div className="space-y-8">
                        <div className="h-[300px] w-full">
                            <h5 className="text-sm font-bold mb-4 text-right">{t("reports.volumeTrend")}</h5>
                            <ResponsiveContainer className="notranslate" width="100%" height="100%">
                                <AreaChart data={data}>
                                    <defs>
                                        <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8} />
                                            <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                                    <XAxis dataKey="label" tick={{ fontSize: 11 }} tickFormatter={fmt} />
                                    <YAxis tick={{ fontSize: 12 }} />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: "hsl(var(--card))",
                                            border: "1px solid hsl(var(--border))",
                                            borderRadius: "8px",
                                            direction: "rtl",
                                        }}
                                        labelFormatter={fmt}
                                    />
                                    <Legend />
                                    <Area type="monotone" dataKey="total" name={t("charts.totalConversations")} stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorTotal)" />
                                    <Area type="monotone" dataKey="positive" name={t("charts.positive")} stroke="hsl(158, 64%, 35%)" fill="transparent" />
                                    <Area type="monotone" dataKey="negative" name={t("charts.negative")} stroke="hsl(0, 84%, 60%)" fill="transparent" />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>

                        <div className="h-[350px] w-full">
                            <h5 className="text-sm font-bold mb-4 text-right">{t("reports.problemsAnalysis")}</h5>
                            <ResponsiveContainer className="notranslate" width="100%" height="100%">
                                <BarChart data={data}>
                                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                                    <XAxis dataKey="label" tick={{ fontSize: 11 }} tickFormatter={fmt} />
                                    <YAxis />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: "hsl(var(--card))",
                                            border: "1px solid hsl(var(--border))",
                                            borderRadius: "8px",
                                            direction: "rtl",
                                        }}
                                        labelFormatter={fmt}
                                    />
                                    <Legend />
                                    <Bar dataKey="total" name={t("reports.total")} fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                                    <Bar dataKey="negative" name={t("charts.negative")} fill="hsl(0, 84%, 60%)" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>

                        <div className="w-full">
                            <h5 className="text-sm font-bold mb-4 text-right">{t("reports.categoryDist")}</h5>
                            <div className="space-y-3">
                                {(() => {
                                    const catTotals: Record<string, number> = {};
                                    data.forEach(item => {
                                        if (item.categories) {
                                            Object.entries(item.categories).forEach(([cat, count]) => {
                                                catTotals[cat] = (catTotals[cat] || 0) + (count as number);
                                            });
                                        }
                                    });
                                    const sorted = Object.entries(catTotals)
                                        .map(([name, value]) => ({ name, value }))
                                        .sort((a, b) => b.value - a.value);
                                    const maxVal = sorted[0]?.value || 1;
                                    return sorted.map((item, idx) => (
                                        <div key={idx} className="flex items-center gap-3">
                                            <span className="w-36 text-sm text-right shrink-0 truncate" title={item.name}>{item.name}</span>
                                            <div className="flex-1 h-6 bg-muted rounded-full overflow-hidden">
                                                <div
                                                    className="h-full rounded-full bg-primary transition-all duration-500"
                                                    style={{ width: `${(item.value / maxVal) * 100}%` }}
                                                />
                                            </div>
                                            <span className="w-10 text-sm font-bold text-right shrink-0">{item.value}</span>
                                        </div>
                                    ));
                                })()}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            <div className="flex justify-end p-5 border-t border-border">
                <button
                    className="flex items-center gap-2 rounded-md bg-secondary px-4 py-2 text-sm font-bold text-secondary-foreground hover:opacity-90 transition-all"
                    onClick={handleExportCSV}
                >
                    {t("reports.downloadCsv")} <Download className="h-4 w-4" />
                </button>
            </div>
        </div >
    );
}
