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

const periods = [
    { id: 'daily', label: 'يومي' },
    { id: 'weekly', label: 'أسبوعي' },
    { id: 'monthly', label: 'شهري' },
    { id: 'quarterly', label: 'ربع سنوي (3 أشهر)' },
    { id: 'yearly', label: 'سنوي' },
];

export function ManagerPeriodicReports() {
    const [selectedPeriod, setSelectedPeriod] = useState('monthly');
    const [data, setData] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchReport();
    }, [selectedPeriod]);

    const fetchReport = async () => {
        setLoading(true);
        try {
            const response = await fetch(`${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/analytics/reports?period=${selectedPeriod}`, {
                headers: {
                    'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`
                }
            });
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
        csvContent += "الفترة,الإجمالي,إيجابي,محايد,سلبي\n";

        data.forEach(row => {
            csvContent += `${row.label},${row.total},${row.positive},${row.neutral},${row.negative}\n`;
        });

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", `تقرير_سينت_بنك_${selectedPeriod}_${new Date().toLocaleDateString('ar-EG')}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="rounded-lg border border-border bg-card shadow-card">
            <div className="flex items-center justify-between border-b border-border p-5">
                <div className="text-right">
                    <h3 className="text-lg font-bold flex items-center gap-2 justify-end">
                        التقارير التحليلية الدورية <FileBox className="h-5 w-5 text-primary" />
                    </h3>
                    <p className="text-sm text-muted-foreground">
                        عرض الاتجاهات وتصنيفات المحادثات خلال فترات زمنية محددة
                    </p>
                </div>

                <select
                    className="rounded-md border border-border bg-background p-2 text-sm"
                    value={selectedPeriod}
                    onChange={(e) => setSelectedPeriod(e.target.value)}
                >
                    {periods.map(p => (
                        <option key={p.id} value={p.id}>{p.label}</option>
                    ))}
                </select>
            </div>

            <div className="grid gap-4 p-5 md:grid-cols-3">
                <div className="rounded-lg bg-primary/5 p-4 border border-primary/10">
                    <p className="text-xs text-muted-foreground">إجمالي المحادثات للفترة</p>
                    <div className="flex items-center justify-between mt-1">
                        <h4 className="text-2xl font-bold">{totalConvs}</h4>
                        <BarChart3 className="h-8 w-8 text-primary opacity-50" />
                    </div>
                </div>

                <div className="rounded-lg bg-orange-500/5 p-4 border border-orange-500/10">
                    <p className="text-xs text-muted-foreground">التغيير عن الفترة السابقة</p>
                    <div className="flex items-center justify-between mt-1">
                        <h4 className={cn("text-2xl font-bold", trendValue >= 0 ? "text-green-600" : "text-orange-600")}>
                            {trendValue >= 0 ? "+" : ""}{trendValue.toFixed(1)}%
                        </h4>
                        <TrendingUp className={cn("h-8 w-8 opacity-50", trendValue >= 0 ? "text-green-500" : "text-orange-500")} />
                    </div>
                </div>

                <div className="rounded-lg bg-green-500/5 p-4 border border-green-500/10">
                    <p className="text-xs text-muted-foreground">معدل الإيجابية العام</p>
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
                        <div className="h-[300px] w-full" dir="ltr">
                            <h5 className="text-sm font-bold mb-4 text-right">اتجاه حجم الخدمة والمشاعر</h5>
                            <ResponsiveContainer className="notranslate" dir="ltr" width="100%" height="100%">
                                <AreaChart data={data}>
                                    <defs>
                                        <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8} />
                                            <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                                    <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                                    <YAxis tick={{ fontSize: 12 }} />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: "hsl(var(--card))",
                                            border: "1px solid hsl(var(--border))",
                                            borderRadius: "8px",
                                            direction: "rtl",
                                        }}
                                    />
                                    <Legend />
                                    <Area type="monotone" dataKey="total" name="إجمالي المحادثات" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorTotal)" />
                                    <Area type="monotone" dataKey="positive" name="إيجابي" stroke="hsl(158, 64%, 35%)" fill="transparent" />
                                    <Area type="monotone" dataKey="negative" name="سلبي" stroke="hsl(0, 84%, 60%)" fill="transparent" />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>

                        <div className="h-[350px] w-full" dir="ltr">
                            <h5 className="text-sm font-bold mb-4 text-right">تحليل المشاكل مقارنة بالفترة</h5>
                            <ResponsiveContainer className="notranslate" dir="ltr" width="100%" height="100%">
                                <BarChart data={data}>
                                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                                    <XAxis dataKey="label" />
                                    <YAxis />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: "hsl(var(--card))",
                                            border: "1px solid hsl(var(--border))",
                                            borderRadius: "8px",
                                            direction: "rtl",
                                        }}
                                    />
                                    <Legend />
                                    <Bar dataKey="total" name="الإجمالي" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                                    <Bar dataKey="negative" name="سلبي" fill="hsl(0, 84%, 60%)" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>

                        <div className="h-[350px] w-full" dir="ltr">
                            <h5 className="text-sm font-bold mb-4 text-right">توزيع المحادثات حسب الفئة خلال الفترة</h5>
                            <ResponsiveContainer className="notranslate" dir="ltr" width="100%" height="100%">
                                <BarChart
                                    layout="vertical"
                                    data={(() => {
                                        const catTotals: Record<string, number> = {};
                                        data.forEach(item => {
                                            if (item.categories) {
                                                Object.entries(item.categories).forEach(([cat, count]) => {
                                                    catTotals[cat] = (catTotals[cat] || 0) + (count as number);
                                                });
                                            }
                                        });
                                        return Object.entries(catTotals)
                                            .map(([name, value]) => ({ name, value }))
                                            .sort((a, b) => b.value - a.value);
                                    })()}
                                >
                                    <CartesianGrid strokeDasharray="3 3" horizontal={false} className="stroke-border" />
                                    <XAxis type="number" />
                                    <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 12 }} />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: "hsl(var(--card))",
                                            border: "1px solid hsl(var(--border))",
                                            borderRadius: "8px",
                                            direction: "rtl",
                                        }}
                                    />
                                    <Bar dataKey="value" name="عدد المحادثات" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                )}
            </div>

            <div className="flex justify-end p-5 border-t border-border">
                <button
                    className="flex items-center gap-2 rounded-md bg-secondary px-4 py-2 text-sm font-bold text-secondary-foreground hover:opacity-90 transition-all"
                    onClick={handleExportCSV}
                >
                    تنزيل البيانات (CSV) <Download className="h-4 w-4" />
                </button>
            </div>
        </div>
    );
}
