import { Separator } from "@/components/ui/separator";

export function Footer() {
  return (
    <footer className="border-t border-border bg-background px-6 py-4">
      <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
        {/* Copyright */}
        <div className="text-center md:text-right">
          <p className="text-sm text-foreground">
            © 2024 البنك الإسلامي الفلسطيني - جميع الحقوق محفوظة
          </p>
          <p className="text-xs text-muted-foreground">
            مدعوم بتقنية الذكاء الاصطناعي من{" "}
            <span className="font-medium text-primary">Connexease</span>
          </p>
        </div>

        {/* Links */}
        <div className="flex items-center gap-2 text-sm">
          <a
            href="#"
            className="text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            سياسة الخصوصية
          </a>
          <Separator orientation="vertical" className="h-4" />
          <a
            href="#"
            className="text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            الشروط والأحكام
          </a>
          <Separator orientation="vertical" className="h-4" />
          <a
            href="#"
            className="text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            الدعم الفني
          </a>
        </div>
      </div>
    </footer>
  );
}
