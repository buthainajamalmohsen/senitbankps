import { Activity, CheckCircle, XCircle, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

interface SystemHealthProps {
  className?: string;
}

const services = [
  { name: "خدمة تحليل المشاعر", status: "operational", latency: "45ms" },
  { name: "اتصال واتساب", status: "operational", latency: "120ms" },
  { name: "اتصال فيسبوك", status: "operational", latency: "89ms" },
  { name: "قاعدة البيانات", status: "operational", latency: "12ms" },
];

export function SystemHealth({ className }: SystemHealthProps) {
  const allOperational = services.every((s) => s.status === "operational");

  return (
    <div className={cn("rounded-lg border border-border bg-card p-4 shadow-card", className)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-primary" />
          <span className="text-sm font-medium">حالة النظام</span>
        </div>
        <div
          className={cn(
            "flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium",
            allOperational
              ? "bg-positive/10 text-positive"
              : "bg-negative/10 text-negative"
          )}
        >
          {allOperational ? (
            <>
              <CheckCircle className="h-3 w-3" />
              جميع الخدمات تعمل
            </>
          ) : (
            <>
              <XCircle className="h-3 w-3" />
              يوجد خلل
            </>
          )}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-xs md:grid-cols-4">
        {services.map((service) => (
          <div
            key={service.name}
            className="flex items-center gap-1.5 rounded-md bg-accent/50 px-2 py-1.5"
          >
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                service.status === "operational" ? "bg-positive" : "bg-negative"
              )}
            />
            <span className="truncate text-muted-foreground">{service.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
