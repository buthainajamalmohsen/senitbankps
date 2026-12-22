import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const employees = [
  { name: "سارة خليل", email: "sara.khalil@pib.ps", department: "خدمة العملاء" },
  { name: "أحمد ياسين", email: "ahmad.yaseen@pib.ps", department: "خدمة العملاء" },
  { name: "ليلى حسن", email: "laila.hassan@pib.ps", department: "خدمة العملاء" },
  { name: "محمد عمر", email: "mohammad.omar@pib.ps", department: "خدمة العملاء" },
  { name: "نور الدين", email: "nour.aldeen@pib.ps", department: "خدمة العملاء" },
  { name: "أحمد يوسف", email: "ahmad.yousef@pib.ps", department: "خدمة العملاء" },
  { name: "لينا عمر", email: "lina.omar@pib.ps", department: "خدمة العملاء" },
  { name: "محمود حسن", email: "mahmoud.hassan@pib.ps", department: "خدمة العملاء" },
  { name: "هبة سالم", email: "hiba.salem@pib.ps", department: "خدمة العملاء" },
];

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const results: { email: string; status: string; error?: string }[] = [];

    for (const emp of employees) {
      try {
        // Check if user already exists
        const { data: existingProfile } = await supabaseAdmin
          .from("profiles")
          .select("email")
          .eq("email", emp.email)
          .single();

        if (existingProfile) {
          results.push({ email: emp.email, status: "exists" });
          continue;
        }

        const defaultPassword = Deno.env.get("SEED_DEFAULT_PASSWORD");
        if (!defaultPassword) {
          throw new Error("Missing SEED_DEFAULT_PASSWORD secret.");
        }

        const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
          email: emp.email,
          password: defaultPassword,
          email_confirm: true,
          user_metadata: {
            full_name: emp.name,
          },
        });

        if (authError) {
          results.push({ email: emp.email, status: "error", error: authError.message });
          continue;
        }

        if (authData.user) {
          // Create profile
          const { error: profileError } = await supabaseAdmin
            .from("profiles")
            .insert({
              user_id: authData.user.id,
              full_name: emp.name,
              email: emp.email,
              department: emp.department,
            });

          if (profileError) {
            console.error("Profile error:", profileError);
          }

          // Assign employee role
          const { error: roleError } = await supabaseAdmin
            .from("user_roles")
            .insert({
              user_id: authData.user.id,
              role: "employee",
            });

          if (roleError) {
            console.error("Role error:", roleError);
          }

          results.push({ email: emp.email, status: "created" });
        }
      } catch (error) {
        results.push({ email: emp.email, status: "error", error: String(error) });
      }
    }

    return new Response(JSON.stringify({ success: true, results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error:", error);
    return new Response(JSON.stringify({ error: String(error) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
