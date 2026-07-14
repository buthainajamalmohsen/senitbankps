import { useState, useEffect } from "react";
import { Activity, CheckCircle, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useTranslation } from "react-i18next";

interface SystemHealthProps {
  className?: string;
}

interface ServiceStatus {
  // مفتاح الترجمة للاسم بدل النص الثابت
  nameKey: string;
  operational: boolean;
  latency: string | null;
}

/** فحص حي كل 60 ثانية: السيرفر الخلفي + قاعدة البيانات + الخدمات المهيأة (AI/واتساب) */
async function checkHealth(): Promise<ServiceStatus[]> {
  // قاعدة البيانات: قياس زمن استعلام حقيقي من المتصفح
  const dbStart = performance.now();
  let dbOk = false;
  try {
    const { error } = await supabase
      .from("conversations" as any)
      .select("id", { count: "exact", head: true })
      .limit(1);
    dbOk = !error;
  } catch { /* يبقى false */ }
  const dbLatency = Math.round(performance.now() - dbStart);

  // السيرفر الخلفي: /health الحقيقي مع قياس زمن الرحلة
  let backendOk = false;
  let backendLatency: number | null = null;
  let aiOk = false;
  let whatsappOk = false;
  try {
    const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
    const t0 = performance.now();
    const res = await fetch(`${API_URL}/health`, {
      headers: { "ngrok-skip-browser-warning": "true" },
      signal: AbortSignal.timeout(5000),
    });
    backendLatency = Math.round(performance.now() - t0);
    if (res.ok) {
      backendOk = true;
      const body = await res.json();
      aiOk = Boolean(body?.services?.ai);
      whatsappOk = Boolean(body?.services?.whatsapp);
    }
  } catch { /* يبقى false */ }

  return [
    { nameKey: "systemHealth.ai", operational: aiOk, latency: null },
    { nameKey: "systemHealth.whatsapp", operational: whatsappOk, latency: null },
    { nameKey: "systemHealth.backend", operational: backendOk, latency: backendLatency === null ? null : `${backendLatency}ms` },
    { nameKey: "systemHealth.database", operational: dbOk, latency: `${dbLatency}ms` },
  ];
}

export function SystemHealth({ className }: SystemHealthProps) {
  const { t } = useTranslation();
  const [services, setServices] = useState<ServiceStatus[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    const run = () => {
      checkHealth().then(result => {
        if (!cancelled) setServices(result);
      });
    };
    run();
    const interval = setInterval(run, 60_000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  const allOperational = services !== null && services.every((s) => s.operational);

  return (
    <div className={cn("rounded-lg border border-border bg-card p-4 shadow-card", className)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-primary" />
          <span className="text-sm font-medium">{t("systemHealth.status")}</span>
        </div>
        <div
          className={cn(
            "flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium",
            services === null
              ? "bg-muted text-muted-foreground"
              : allOperational
                ? "bg-positive/10 text-positive"
                : "bg-negative/10 text-negative"
          )}
        >
          {services === null ? (
            <>{t("systemHealth.checking")}</>
          ) : allOperational ? (
            <>
              <CheckCircle className="h-3 w-3" />
              {t("systemHealth.allOperational")}
            </>
          ) : (
            <>
              <XCircle className="h-3 w-3" />
              {t("systemHealth.fault")}
            </>
          )}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-xs md:grid-cols-4">
        {(services || []).map((service) => (
          <div
            key={service.nameKey}
            className="flex items-center gap-1.5 rounded-md bg-accent/50 px-2 py-1.5"
          >
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                service.operational ? "bg-positive" : "bg-negative"
              )}
            />
            <span className="truncate text-muted-foreground">{t(service.nameKey)}</span>
            {service.latency && (
              <span className="mr-auto text-[10px] text-muted-foreground/70">{service.latency}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
