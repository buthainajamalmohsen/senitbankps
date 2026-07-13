export function ChartEmptyState({ message = "Not enough data yet" }: { message?: string }) {
  return (
    <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
      {message}
    </div>
  );
}
