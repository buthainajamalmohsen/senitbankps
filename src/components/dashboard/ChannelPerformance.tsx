import { useState, useEffect } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  fetchConversations,
  fetchRecentMessages,
  satisfactionPercent,
  channelLabel,
  average,
} from "@/lib/dashboardData";
import { ChartEmptyState } from "./ChartEmptyState";

interface ChannelStats {
  channel: string;
  messages: number;
  satisfaction: number | null;
}

export function ChannelPerformance() {
  const [data, setData] = useState<ChannelStats[]>([]);

  useEffect(() => {
    Promise.all([fetchConversations(), fetchRecentMessages()])
      .then(([convs, messages]) => {
        const channelByConv = new Map(convs.map(c => [c.id, channelLabel(c.channel)]));

        // عدد الرسائل الفعلي لكل قناة (آخر 30 يوماً)
        const msgCounts = new Map<string, number>();
        for (const m of messages) {
          const ch = channelByConv.get(m.conversation_id);
          if (ch) msgCounts.set(ch, (msgCounts.get(ch) || 0) + 1);
        }

        // متوسط الرضا الحقيقي لكل قناة
        const satByChannel = new Map<string, number[]>();
        for (const c of convs) {
          const sat = satisfactionPercent(c);
          if (sat === null) continue;
          const ch = channelLabel(c.channel);
          const list = satByChannel.get(ch);
          if (list) list.push(sat);
          else satByChannel.set(ch, [sat]);
        }

        const channels = new Set<string>([
          ...convs.map(c => channelLabel(c.channel)),
        ]);

        const stats = [...channels]
          .map(ch => {
            const avg = average(satByChannel.get(ch) || []);
            return {
              channel: ch,
              messages: msgCounts.get(ch) || 0,
              satisfaction: avg === null ? null : Math.round(avg),
            };
          })
          .sort((a, b) => b.messages - a.messages)
          .slice(0, 4);

        setData(stats);
      })
      .catch(err => console.error("ChannelPerformance load error:", err));
  }, []);

  return (
    <div className="rounded-lg border border-border bg-card p-5 shadow-card">
      <div className="mb-4">
        <h3 className="text-lg font-bold">Channel performance</h3>
        <p className="text-sm text-muted-foreground">
          Comparing message volume across channels (last 30 days)
        </p>
      </div>

      <div className="h-[200px] w-full">
        {data.length === 0 ? (
          <ChartEmptyState message="No messages yet" />
        ) : (
          <ResponsiveContainer className="notranslate" width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ top: 0, right: 0, left: 20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
              <YAxis
                type="category"
                dataKey="channel"
                tick={{ fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                width={60}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  direction: "rtl",
                }}
                formatter={(value: number) => [value, "Message"]}
              />
              <Bar
                dataKey="messages"
                fill="hsl(158, 64%, 35%)"
                radius={[0, 4, 4, 0]}
                barSize={24}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {data.length > 0 && (
        <div className="mt-4 grid grid-cols-3 gap-4 border-t border-border pt-4">
          {data.slice(0, 3).map((item) => (
            <div key={item.channel} className="text-center">
              <p className="text-xs text-muted-foreground">{item.channel}</p>
              <p className="text-lg font-bold text-positive">
                {item.satisfaction === null ? "—" : `${item.satisfaction}%`}
              </p>
              <p className="text-xs text-muted-foreground">Customer satisfaction</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
