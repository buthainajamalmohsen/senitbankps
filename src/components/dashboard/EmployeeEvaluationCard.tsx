import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { ChevronDown, Star, MessageSquare, TrendingUp, TrendingDown, Sparkles, Loader2 } from "lucide-react";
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
  isLoading?: boolean;
  aiSummary?: string;
  strengths?: string[];
  improvements?: string[];
}

interface EmployeeEvaluationCardProps {
  employee: EmployeeEvaluationData;
  onEvaluateWithAI?: (employeeId: string) => void;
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

export function EmployeeEvaluationCard({ employee, onEvaluateWithAI }: EmployeeEvaluationCardProps) {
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
                    {employee.overallScore > 0 ? employee.overallScore.toFixed(1) : "-"}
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
              {/* AI Evaluate Button */}
              {onEvaluateWithAI && employee.totalConversations > 0 && (
                <div className="flex items-center justify-between pb-3 border-b border-border">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MessageSquare className="h-4 w-4" />
                    <span>آخر الرسائل المُقيّمة</span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEvaluateWithAI(employee.id);
                    }}
                    disabled={employee.isLoading}
                    className="gap-2"
                  >
                    {employee.isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    تقييم بالذكاء الاصطناعي
                  </Button>
                </div>
              )}

              {/* AI Summary */}
              {employee.aiSummary && (
                <div className="rounded-lg bg-primary/5 border border-primary/20 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles className="h-4 w-4 text-primary" />
                    <span className="font-medium text-primary">ملخص الذكاء الاصطناعي</span>
                  </div>
                  <p className="text-sm mb-3">{employee.aiSummary}</p>
                  
                  <div className="grid gap-3 sm:grid-cols-2">
                    {employee.strengths && employee.strengths.length > 0 && (
                      <div>
                        <p className="text-xs font-medium text-positive mb-1">نقاط القوة:</p>
                        <ul className="text-xs space-y-1">
                          {employee.strengths.map((s, i) => (
                            <li key={i} className="flex items-start gap-1">
                              <span className="text-positive">•</span>
                              <span>{s}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {employee.improvements && employee.improvements.length > 0 && (
                      <div>
                        <p className="text-xs font-medium text-warning mb-1">مجالات التحسين:</p>
                        <ul className="text-xs space-y-1">
                          {employee.improvements.map((i, idx) => (
                            <li key={idx} className="flex items-start gap-1">
                              <span className="text-warning">•</span>
                              <span>{i}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Messages */}
              {employee.messages.length > 0 ? (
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
                            <span className="font-medium text-muted-foreground">المحادثة: </span>
                            <span className="text-foreground">{msg.customerMessage}</span>
                          </div>

                          {/* Employee Response */}
                          <div className="text-sm">
                            <span className="font-medium text-muted-foreground">الحالة: </span>
                            <span className="text-foreground">{msg.employeeResponse}</span>
                          </div>

                          {/* AI Summary */}
                          <div className="mt-3 rounded-md bg-primary/5 border border-primary/10 p-3">
                            <p className="text-xs font-medium text-primary mb-1">ملخص التقييم:</p>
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
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>لا توجد محادثات لهذا الموظف</p>
                </div>
              )}
            </div>
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
}
