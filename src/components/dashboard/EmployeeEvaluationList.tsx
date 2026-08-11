import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Filter, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmployeeEvaluationCard } from "./EmployeeEvaluationCard";
import { useEmployeeEvaluations } from "@/hooks/useEmployeeEvaluations";
import { Skeleton } from "@/components/ui/skeleton";
import { useTranslation } from "react-i18next";

export function EmployeeEvaluationList() {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("score");
  const { employees, isLoading, error, refetch, evaluateWithAI } = useEmployeeEvaluations();

  const filteredEmployees = employees
    .filter((emp) =>
      (emp.name?.toLowerCase() || "").includes(searchQuery.toLowerCase()) ||
      (emp.department?.toLowerCase() || "").includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === "score") {
        if (a.overallScore === null && b.overallScore === null) return 0;
        if (a.overallScore === null) return 1;
        if (b.overallScore === null) return -1;
        return b.overallScore - a.overallScore;
      }
      if (sortBy === "conversations") return b.totalConversations - a.totalConversations;
      if (sortBy === "trend") return (b.trend ?? -Infinity) - (a.trend ?? -Infinity);
      return 0;
    });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Skeleton className="h-6 w-40 mb-2" />
            <Skeleton className="h-4 w-64" />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-8 text-center">
        <p className="text-destructive font-medium">{error}</p>
        <Button variant="outline" className="mt-4" onClick={refetch}>
          <RefreshCw className="h-4 w-4 ml-2" />
          {t("eval.retry")}
        </Button>
      </div>
    );
  }

  const scoredEmployees = employees.filter((e) => e.overallScore !== null);
  const averageScore = scoredEmployees.length > 0
    ? scoredEmployees.reduce((sum, e) => sum + (e.overallScore as number), 0) / scoredEmployees.length
    : 0;

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-bold">{t("eval.title")}</h3>
          <p className="text-sm text-muted-foreground">
            {t("eval.subtitle")}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={refetch}>
            <RefreshCw className="h-4 w-4 ml-2" />
            {t("eval.refresh")}
          </Button>

          <div className="relative">
            <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={t("eval.searchPlaceholder")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-[200px] pr-9"
            />
          </div>

          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-[160px]">
              <Filter className="h-4 w-4 ml-2" />
              <SelectValue placeholder={t("eval.sortBy")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="score">{t("eval.sortScore")}</SelectItem>
              <SelectItem value="conversations">{t("eval.sortConversations")}</SelectItem>
              <SelectItem value="trend">{t("eval.sortTrend")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-lg border border-border bg-card p-4 text-center">
          <div className="text-2xl font-bold text-primary">
            {averageScore > 0 ? `${averageScore.toFixed(1)}%` : "-"}
          </div>
          <p className="text-sm text-muted-foreground">{t("eval.avgRating")}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4 text-center">
          <div className="text-2xl font-bold text-positive">
            {scoredEmployees.filter((e) => (e.overallScore as number) >= 80).length}
          </div>
          <p className="text-sm text-muted-foreground">{t("eval.excellent")}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4 text-center">
          <div className="text-2xl font-bold text-warning">
            {scoredEmployees.filter((e) => (e.overallScore as number) >= 60 && (e.overallScore as number) < 80).length}
          </div>
          <p className="text-sm text-muted-foreground">{t("eval.good")}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4 text-center">
          <div className="text-2xl font-bold text-negative">
            {scoredEmployees.filter((e) => (e.overallScore as number) < 60).length}
          </div>
          <p className="text-sm text-muted-foreground">{t("eval.needsImprovement")}</p>
        </div>
      </div>

      {/* Employee Cards */}
      <div className="space-y-4">
        {filteredEmployees?.map((employee) => (
          <EmployeeEvaluationCard
            key={employee.id}
            employee={employee}
            onEvaluateWithAI={evaluateWithAI}
          />
        ))}
      </div>

      {filteredEmployees.length === 0 && (
        <div className="rounded-lg border border-border bg-card p-8 text-center">
          <p className="text-muted-foreground">
            {employees.length === 0
              ? t("eval.noStaff")
              : t("eval.noMatch")}
          </p>
        </div>
      )}
    </div>
  );
}
