import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type AppRole = "admin" | "manager" | "employee";

interface Profile {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  department: string | null;
  status: 'pending' | 'active' | 'rejected';
  rejection_reason?: string | null;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  role: AppRole | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  hasPermission: (requiredRole: AppRole | AppRole[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// تسجيل خروج تلقائي بعد 6 ساعات من وقت تسجيل الدخول (وقت مطلق، وليس خمول)
const SESSION_MAX_MS = 6 * 60 * 60 * 1000;
const LOGIN_AT_KEY = "senitbank_login_at";
const SESSION_CHECK_INTERVAL_MS = 60 * 1000;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [role, setRole] = useState<AppRole | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchUserData = async (userId: string) => {
    try {
      // Fetch profile
      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", userId)
        .single();

      if (profileData) {
        setProfile(profileData as unknown as Profile);
      }

      // Fetch role
      const { data: roleData, error: roleError } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId)
        .maybeSingle(); // Use maybeSingle to avoid error if not found

      if (roleData) {
        setRole(roleData.role as AppRole);
      } else {
        setRole("employee"); // Default role if none assigned
      }
    } catch (error) {
      console.error("Error fetching user data:", error);
      setRole("employee"); // Fail-safe default
    }
  };

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);

        if (session?.user) {
          // نسجّل وقت بداية الجلسة عند تسجيل دخول فعلي فقط — لا نلمسه عند
          // تجديد التوكن (TOKEN_REFRESHED) أو استرجاع جلسة قائمة، حتى لا تتجدد
          // مهلة الـ 6 ساعات بلا داعٍ.
          if (event === "SIGNED_IN") {
            localStorage.setItem(LOGIN_AT_KEY, String(Date.now()));
          }
          // Defer Supabase calls with setTimeout
          setTimeout(() => {
            fetchUserData(session.user.id);
          }, 0);
        } else {
          localStorage.removeItem(LOGIN_AT_KEY);
          setProfile(null);
          setRole(null);
        }
        setLoading(false);
      }
    );

    // THEN check for existing session
    supabase.auth.getSession()
      .then(({ data: { session } }) => {
        setSession(session);
        setUser(session?.user ?? null);
        if (session?.user) {
          // جلسة قائمة من قبل بلا وقت بداية محفوظ (أول تشغيل بعد هذا التحديث،
          // أو تصفّح خاص) → نعتبرها بدأت الآن كأفضل تقدير متاح.
          if (!localStorage.getItem(LOGIN_AT_KEY)) {
            localStorage.setItem(LOGIN_AT_KEY, String(Date.now()));
          }
          fetchUserData(session.user.id);
        }
      })
      .catch((err) => {
        console.error("Supabase connection failed:", err);
      })
      .finally(() => {
        setLoading(false);
      });

    return () => subscription.unsubscribe();
  }, []);

  // فحص دوري: تسجيل خروج قسري إذا مرّ 6 ساعات على وقت تسجيل الدخول المحفوظ،
  // بغض النظر عن النشاط (وقت مطلق وليس مهلة خمول). يفحص فوراً عند التحميل
  // أيضاً حتى يخرج المستخدم مباشرة لو فتح التبويب بعد انتهاء المهلة أصلاً.
  useEffect(() => {
    const checkSessionExpiry = async () => {
      const loginAt = Number(localStorage.getItem(LOGIN_AT_KEY) || 0);
      if (loginAt && Date.now() - loginAt >= SESSION_MAX_MS) {
        await supabase.auth.signOut();
      }
    };

    checkSessionExpiry();
    const interval = setInterval(checkSessionExpiry, SESSION_CHECK_INTERVAL_MS);
    return () => clearInterval(interval);
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error };
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    const redirectUrl = `${window.location.origin}/`;

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          full_name: fullName,
        },
      },
    });
    return { error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setProfile(null);
    setRole(null);
  };

  const hasPermission = (requiredRole: AppRole | AppRole[]) => {
    if (!role) return false;

    const roleHierarchy: Record<AppRole, number> = {
      admin: 3,
      manager: 2,
      employee: 1,
    };

    if (Array.isArray(requiredRole)) {
      return requiredRole.some(r => roleHierarchy[role] >= roleHierarchy[r]);
    }

    return roleHierarchy[role] >= roleHierarchy[requiredRole];
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        role,
        loading,
        signIn,
        signUp,
        signOut,
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
