import { useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { Home, ArrowLeft, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import pibLogo from "@/assets/pib-logo.jpg";

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gradient-mesh px-6 py-12 text-center" dir="rtl">
      <div className="w-full max-w-md space-y-8">
        {/* Brand */}
        <div className="flex flex-col items-center gap-3">
          <img src={pibLogo} alt="شعار البنك الإسلامي الفلسطيني" className="h-14 w-14 rounded-2xl object-contain ring-2 ring-primary/20" />
          <h1 className="text-xl font-black">
            Senti<span className="text-secondary">Bank</span>
          </h1>
        </div>

        {/* 404 */}
        <div className="space-y-4">
          <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
            <span className="gradient-text text-7xl font-black tracking-tight" data-numeric>404</span>
          </div>
          <div className="flex h-14 w-14 mx-auto items-center justify-center rounded-2xl bg-primary/10">
            <Compass className="h-7 w-7 text-primary" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold">الصفحة غير موجودة</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              عذراً، الصفحة التي تبحث عنها غير متوفرة أو تم نقلها. تحقّق من الرابط أو عُد إلى الصفحة الرئيسية.
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90" onClick={() => navigate("/")}>
            <Home className="h-4 w-4" aria-hidden="true" />
            الصفحة الرئيسية
          </Button>
          <Button variant="outline" className="gap-2" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            العودة للخلف
          </Button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
