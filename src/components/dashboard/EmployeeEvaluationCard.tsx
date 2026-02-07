import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { ChevronDown, Star, MessageSquare, TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface MessageEvaluation {
  id: string;
  customerMessage: string;
  employeeResponse: string;
  summary: string;
  score: number;
  sentiment: "positive" | "neutral" | "negative";
}

interface EmployeeEvaluationData {
  id: string;
  name: string;
  avatar?: string;
  department: string;
  overallScore: number;
  totalConversations: number;
  avgResponseTime: string;
  trend: number;
  messages: MessageEvaluation[];
}

interface EmployeeEvaluationCardProps {
  employee: EmployeeEvaluationData;
}

const getScoreColor = (score: number) => {
  if (score >= 8) return "text-positive";
  if (score >= 6) return "text-warning";
  return "text-negative";
};

const getScoreBgColor = (score: number) => {
  if (score >= 8) return "bg-positive";
  if (score >= 6) return "bg-warning";
  return "bg-negative";
};

const getSentimentBadge = (sentiment: "positive" | "neutral" | "negative") => {
  const variants = {
    positive: "bg-positive/10 text-positive border-positive/20",
    neutral: "bg-secondary/10 text-secondary-foreground border-secondary/20",
    negative: "bg-negative/10 text-negative border-negative/20",
  };
  const labels = {
    positive: "إيجابي",
    neutral: "محايد",
    negative: "سلبي",
  };
  return (
    <Badge variant="outline" className={cn("text-xs", variants[sentiment])}>
      {labels[sentiment]}
    </Badge>
  );
};

export function EmployeeEvaluationCard({ employee }: EmployeeEvaluationCardProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Card>
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger asChild>
          <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Avatar className="h-12 w-12">
                  <AvatarImage src={employee.avatar} />
                  <AvatarFallback className="bg-primary/10 text-primary">
                    {employee.name.slice(0, 2)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <CardTitle className="text-base">{employee.name}</CardTitle>
                  <p className="text-sm text-muted-foreground">{employee.department}</p>
                </div>
              </div>

              <div className="flex items-center gap-6">
                {/* Overall Score */}
                <div className="text-center">
                  <div className={cn("text-2xl font-bold", getScoreColor(employee.overallScore))}>
                    {employee.overallScore.toFixed(1)}
                    <span className="text-sm text-muted-foreground">/10</span>
                  </div>
                  <p className="text-xs text-muted-foreground">التقييم العام</p>
                </div>

                {/* Stats */}
                <div className="hidden md:flex items-center gap-4 text-sm">
                  <div className="text-center">
                    <div className="font-semibold">{employee.totalConversations}</div>
                    <p className="text-xs text-muted-foreground">محادثة</p>
                  </div>
                  <div className="text-center">
                    <div className="font-semibold">{employee.avgResponseTime}</div>
                    <p className="text-xs text-muted-foreground">وقت الرد</p>
                  </div>
                  <div className="flex items-center gap-1">
                    {employee.trend >= 0 ? (
                      <TrendingUp className="h-4 w-4 text-positive" />
                    ) : (
                      <TrendingDown className="h-4 w-4 text-negative" />
                    )}
                    <span className={employee.trend >= 0 ? "text-positive" : "text-negative"}>
                      {employee.trend >= 0 ? "+" : ""}{employee.trend}%
                    </span>
                  </div>
                </div>

                <ChevronDown
                  className={cn(
                    "h-5 w-5 text-muted-foreground transition-transform",
                    isOpen && "rotate-180"
                  )}
                />
              </div>
            </div>
          </CardHeader>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <CardContent className="pt-0">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <MessageSquare className="h-4 w-4" />
                <span>آخر الرسائل المُقيّمة</span>
              </div>

              <div className="space-y-3">
                {employee.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className="rounded-lg border border-border bg-muted/30 p-4"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 space-y-2">
                        {/* Customer Message */}
                        <div className="text-sm">
                          <span className="font-medium text-muted-foreground">العميل: </span>
                          <span className="text-foreground">"{msg.customerMessage}"</span>
                        </div>

                        {/* Employee Response */}
                        <div className="text-sm">
                          <span className="font-medium text-muted-foreground">الموظف: </span>
                          <span className="text-foreground">"{msg.employeeResponse}"</span>
                        </div>

                        {/* AI Summary */}
                        <div className="mt-3 rounded-md bg-primary/5 border border-primary/10 p-3">
                          <p className="text-xs font-medium text-primary mb-1">ملخص الذكاء الاصطناعي:</p>
                          <p className="text-sm">{msg.summary}</p>
                        </div>
                      </div>

                      {/* Score & Sentiment */}
                      <div className="flex flex-col items-center gap-2">
                        <div
                          className={cn(
                            "flex h-14 w-14 items-center justify-center rounded-full text-white font-bold text-lg",
                            getScoreBgColor(msg.score)
                          )}
                        >
                          {msg.score}
                        </div>
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={cn(
                                "h-3 w-3",
                                star <= Math.round(msg.score / 2)
                                  ? "fill-secondary text-secondary"
                                  : "text-muted"
                              )}
                            />
                          ))}
                        </div>
                        {getSentimentBadge(msg.sentiment)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
}
