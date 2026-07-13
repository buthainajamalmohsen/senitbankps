import { Component, type ReactNode } from "react";

interface Props { children: ReactNode }
interface State { error: Error | null }

/**
 * حاجز أخطاء عام: أي انهيار Runtime في الواجهة يعرض بطاقة خطأ واضحة
 * بدل الصفحة البيضاء الصامتة — مع زر إعادة تحميل وتفاصيل الخطأ للمطور.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: { componentStack?: string | null }) {
    console.error("💥 [ErrorBoundary]", error, info?.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div dir="rtl" className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="w-full max-w-lg rounded-2xl border border-destructive/30 bg-card p-8 text-center shadow-lg">
          <p className="text-4xl mb-3">⚠️</p>
          <h1 className="text-xl font-bold text-foreground mb-2">An unexpected error occurred</h1>
          <p className="text-sm text-muted-foreground mb-4">
            The interface hit an error while rendering. Reload the page, and if the error persists send the details below to the developer.
          </p>
          <pre dir="ltr" className="mb-5 max-h-40 overflow-auto rounded-lg bg-muted p-3 text-left text-xs text-destructive whitespace-pre-wrap">
            {this.state.error.message}
            {"\n"}
            {this.state.error.stack?.split("\n").slice(1, 4).join("\n")}
          </pre>
          <button
            onClick={() => window.location.reload()}
            className="rounded-xl bg-primary px-6 py-2.5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Reload the page
          </button>
        </div>
      </div>
    );
  }
}
