export function ChartEmptyState({ message = "لا توجد بيانات كافية بعد" }: { message?: string }) {
  return (
    <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
      {message}
    </div>
  );
}
