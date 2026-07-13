import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Filter, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmployeeEvaluationCard } from "./EmployeeEvaluationCard";
import { useEmployeeEvaluations } from "@/hooks/useEmployeeEvaluations";
import { Skeleton } from "@/components/ui/skeleton";

export function EmployeeEvaluationList() {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("score");
  const { employees, isLoading, error, refetch, evaluateWithAI } = useEmployeeEvaluations();

  const filteredEmployees = employees
    .filter((emp) =>
      (emp.name?.toLowerCase() || "").includes(searchQuery.toLowerCase()) ||
      (emp.department?.toLowerCase() || "").includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === "score") return b.overallScore - a.overallScore;
      if (sortBy === "conversations") return b.totalConversations - a.totalConversations;
      if (sortBy === "trend") return b.trend - a.trend;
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
          Retry
        </Button>
      </div>
    );
  }

  const averageScore = employees.length > 0
    ? employees.reduce((sum, e) => sum + e.overallScore, 0) / employees.length
    : 0;

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-bold">Evaluate staff performance</h3>
          <p className="text-sm text-muted-foreground">
            Evaluate each employee with AI-generated message summaries
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={refetch}>
            <RefreshCw className="h-4 w-4 ml-2" />
            Refresh
          </Button>

          <div className="relative">
            <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search for an employee..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-[200px] pr-9"
            />
          </div>

          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-[160px]">
              <Filter className="h-4 w-4 ml-2" />
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="score">Top rating</SelectItem>
              <SelectItem value="conversations">Number of conversations</SelectItem>
              <SelectItem value="trend">Biggest improvement</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-lg border border-border bg-card p-4 text-center">
          <div className="text-2xl font-bold text-primary">
            {averageScore > 0 ? averageScore.toFixed(1) : "-"}
          </div>
          <p className="text-sm text-muted-foreground">Overall average rating</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4 text-center">
          <div className="text-2xl font-bold text-positive">
            {employees.filter((e) => e.overallScore >= 8).length}
          </div>
          <p className="text-sm text-muted-foreground">Excellent performance</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4 text-center">
          <div className="text-2xl font-bold text-warning">
            {employees.filter((e) => e.overallScore >= 6 && e.overallScore < 8).length}
          </div>
          <p className="text-sm text-muted-foreground">Good performance</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4 text-center">
          <div className="text-2xl font-bold text-negative">
            {employees.filter((e) => e.overallScore < 6 && e.overallScore > 0).length}
          </div>
          <p className="text-sm text-muted-foreground">Needs improvement</p>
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
              ? "No staff currently"
              : "No staff match the search"}
          </p>
        </div>
      )}
    </div>
  );
}
