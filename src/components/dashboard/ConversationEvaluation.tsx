import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { Star, TrendingUp, TrendingDown, User, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

interface ConversationEvaluationProps {
  evaluation: {
    overallScore: number;
    serviceQuality: number;
    customerSatisfaction: number;
    professionalism: number;
    empathy: number;
    problemResolution: number;
    strengths: string[];
    weaknesses: string[];
    recommendations: string[];
    employeeName: string;
    conversationTime: string;
  };
}

export function ConversationEvaluation({ evaluation }: ConversationEvaluationProps) {
  const radarData = [
    { subject: "Service quality", score: evaluation.serviceQuality, fullMark: 100 },
    { subject: "Customer satisfaction", score: evaluation.customerSatisfaction, fullMark: 100 },
    { subject: "Professionalism", score: evaluation.professionalism, fullMark: 100 },
    { subject: "Empathy", score: evaluation.empathy, fullMark: 100 },
    { subject: "Problem resolution", score: evaluation.problemResolution, fullMark: 100 },
  ];

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-positive";
    if (score >= 60) return "text-secondary-foreground";
    return "text-negative";
  };

  const getScoreBg = (score: number) => {
    if (score >= 80) return "bg-positive/10 border-positive/20";
    if (score >= 60) return "bg-secondary/10 border-secondary/20";
    return "bg-negative/10 border-negative/20";
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold">Evaluate the conversation with AI</h3>
          <p className="text-sm text-muted-foreground">
            Comprehensive analysis of interaction quality with the customer
          </p>
        </div>
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <User className="h-4 w-4" />
            {evaluation.employeeName}
          </div>
          <div className="flex items-center gap-1">
            <Clock className="h-4 w-4" />
            {evaluation.conversationTime}
          </div>
        </div>
      </div>

      {/* Overall Score */}
      <div
        className={cn(
          "flex items-center justify-between rounded-lg border p-5",
          getScoreBg(evaluation.overallScore)
        )}
      >
        <div>
          <p className="text-sm font-medium text-muted-foreground">Overall rating</p>
          <p className={cn("text-4xl font-bold", getScoreColor(evaluation.overallScore))}>
            {evaluation.overallScore}%
          </p>
        </div>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <Star
              key={star}
              className={cn(
                "h-6 w-6",
                star <= Math.round(evaluation.overallScore / 20)
                  ? "fill-secondary text-secondary"
                  : "text-muted"
              )}
            />
          ))}
        </div>
      </div>

      {/* Radar Chart */}
      <div className="rounded-lg border border-border bg-card p-5">
        <h4 className="mb-4 font-bold">Detailed performance analysis</h4>
        <div className="h-[280px] w-full">
          <ResponsiveContainer className="notranslate" width="100%" height="100%">
            <RadarChart data={radarData}>
              <PolarGrid className="stroke-border" />
              <PolarAngleAxis
                dataKey="subject"
                tick={{ fontSize: 12, fill: "hsl(var(--foreground))" }}
              />
              <PolarRadiusAxis
                angle={90}
                domain={[0, 100]}
                tick={{ fontSize: 10 }}
              />
              <Radar
                name="Rating"
                dataKey="score"
                stroke="hsl(158, 64%, 35%)"
                fill="hsl(158, 64%, 35%)"
                fillOpacity={0.3}
                strokeWidth={2}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  direction: "rtl",
                }}
                formatter={(value: number) => [`${value}%`, "Score"]}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Strengths & Weaknesses */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-positive/20 bg-positive/5 p-4">
          <div className="mb-3 flex items-center gap-2 font-bold text-positive">
            <TrendingUp className="h-5 w-5" />
            Strengths
          </div>
          <ul className="space-y-2">
            {evaluation.strengths.map((strength, index) => (
              <li key={index} className="flex items-start gap-2 text-sm">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-positive" />
                {strength}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-lg border border-negative/20 bg-negative/5 p-4">
          <div className="mb-3 flex items-center gap-2 font-bold text-negative">
            <TrendingDown className="h-5 w-5" />
            Improvement points
          </div>
          <ul className="space-y-2">
            {evaluation.weaknesses.map((weakness, index) => (
              <li key={index} className="flex items-start gap-2 text-sm">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-negative" />
                {weakness}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Recommendations */}
      <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
        <h4 className="mb-3 font-bold text-primary">AI recommendations</h4>
        <ul className="space-y-2">
          {evaluation.recommendations.map((rec, index) => (
            <li key={index} className="flex items-start gap-2 text-sm">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                {index + 1}
              </span>
              {rec}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
