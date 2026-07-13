import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Clock, LogOut, CheckCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import pibLogo from "@/assets/pib-logo-official.jpg";

export default function PendingApproval() {
  const navigate = useNavigate();
  const { profile, signOut } = useAuth();

  // لو الـ profile أصبح active (بعد موافقة الأدمن) → redirect تلقائي
  useEffect(() => {
    if (profile?.status === 'active') {
      navigate("/admin");
      return;
    }
    if (profile?.status === 'rejected') return;

    // Realtime: استمع لتغيير status في profiles
    const channel = supabase
      .channel('profile-status-watch')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `user_id=eq.${profile?.user_id}` },
        (payload: any) => {
          if (payload.new?.status === 'active') navigate("/admin");
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [profile, navigate]);

  const handleSignOut = async () => {
    await signOut();
    navigate("/auth");
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gradient-mesh p-6" dir="rtl">
      <div className="w-full max-w-md text-center space-y-8">

        {/* Logo */}
        <div className="flex flex-col items-center gap-3">
          <img src={pibLogo} alt="PIB Logo" className="h-16 w-16 rounded-2xl object-contain ring-2 ring-primary/20" />
          <h1 className="text-xl font-black text-foreground">
            Senti<span className="text-primary">Bank</span>
          </h1>
        </div>

        {/* Status card */}
        <div className="card-elevated rounded-2xl p-8 shadow-card space-y-6">
          {profile?.status === 'rejected' ? (
            <>
              <div className="flex h-16 w-16 mx-auto items-center justify-center rounded-full bg-destructive/10">
                <LogOut className="h-8 w-8 text-destructive" />
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-bold text-foreground">Request rejected</h2>
                <p className="text-sm text-muted-foreground">
                  {profile.rejection_reason || "The registration request was not accepted. Contact the system administrator for more information."}
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="flex h-16 w-16 mx-auto items-center justify-center rounded-full bg-primary/10">
                <Clock className="h-8 w-8 text-primary animate-pulse" />
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-bold text-foreground">Your request is under review</h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Your registration request was received successfully. It will be reviewed by the system administrator and you'll be notified upon approval.
                </p>
              </div>

              <div className="rounded-xl bg-muted/50 p-4 text-right space-y-1">
                <p className="text-xs text-muted-foreground">Registered account</p>
                <p className="text-sm font-semibold">{profile?.full_name}</p>
                <p dir="ltr" className="text-xs text-muted-foreground text-right">{profile?.email}</p>
              </div>

              <div className="flex items-center gap-2 justify-center text-xs text-muted-foreground">
                <CheckCircle className="h-3.5 w-3.5 text-primary" />
                <span>You will be redirected automatically upon approval</span>
              </div>
            </>
          )}
        </div>

        <Button variant="outline" onClick={handleSignOut} className="gap-2 w-full">
          <LogOut className="h-4 w-4" />
          Sign out
        </Button>
      </div>
    </div>
  );
}
