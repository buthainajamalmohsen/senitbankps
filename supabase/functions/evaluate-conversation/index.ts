import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface ConversationForEvaluation {
  customer_name: string;
  channel: string;
  sentiment: string | null;
  satisfaction_score: number | null;
  response_time_minutes: number | null;
  status: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Authentication check
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      console.error("Missing or invalid Authorization header");
      return new Response(
        JSON.stringify({ error: "غير مصرح" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create Supabase client with user's JWT
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
    
    if (!supabaseUrl || !supabaseAnonKey) {
      console.error("Missing Supabase environment variables");
      throw new Error("خطأ في تكوين الخادم");
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    // Verify user authentication using getClaims
    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    
    if (claimsError || !claimsData?.claims) {
      console.error("JWT validation failed:", claimsError);
      return new Response(
        JSON.stringify({ error: "غير مصرح - جلسة غير صالحة" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const userId = claimsData.claims.sub;
    console.log("Authenticated user:", userId);

    // Authorization check - verify user has manager or admin role
    const { data: roleData, error: roleError } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .single();

    if (roleError) {
      console.error("Role check error:", roleError);
      return new Response(
        JSON.stringify({ error: "فشل في التحقق من الصلاحيات" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!roleData || !["admin", "manager"].includes(roleData.role)) {
      console.error("User lacks required role. User role:", roleData?.role);
      return new Response(
        JSON.stringify({ error: "غير مصرح - يتطلب صلاحيات مدير أو مشرف" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Authorization successful. User role:", roleData.role);

    // Parse request body
    const { conversations, employee_name } = await req.json();

    if (!conversations || !Array.isArray(conversations) || conversations.length === 0) {
      return new Response(
        JSON.stringify({ error: "لا توجد محادثات للتقييم" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!employee_name || typeof employee_name !== "string") {
      return new Response(
        JSON.stringify({ error: "اسم الموظف مطلوب" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      console.error("LOVABLE_API_KEY is not configured");
      throw new Error("خدمة الذكاء الاصطناعي غير متوفرة");
    }

    const prompt = `أنت محلل أداء موظفين في بنك. قم بتحليل المحادثات التالية للموظف "${employee_name}" وأعطِ تقييماً شاملاً.

المحادثات:
${conversations.map((c: ConversationForEvaluation, i: number) => `
محادثة ${i + 1}:
- اسم العميل: ${c.customer_name}
- القناة: ${c.channel}
- المشاعر: ${c.sentiment || 'غير محدد'}
- درجة الرضا: ${c.satisfaction_score || 'غير محدد'}/5
- وقت الرد: ${c.response_time_minutes || 'غير محدد'} دقيقة
- الحالة: ${c.status === 'resolved' ? 'تم الحل' : c.status === 'open' ? 'مفتوحة' : 'معلقة'}
`).join('\n')}

قم بإرجاع تحليل بالصيغة التالية فقط:`;

    console.log("Calling AI gateway for evaluation...");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: "أنت محلل أداء خبير في خدمة العملاء البنكية. أجب بالعربية فقط." },
          { role: "user", content: prompt },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "evaluate_employee",
              description: "تقييم أداء الموظف بناءً على المحادثات",
              parameters: {
                type: "object",
                properties: {
                  overall_score: {
                    type: "number",
                    description: "التقييم العام من 1-10",
                  },
                  summary: {
                    type: "string",
                    description: "ملخص الأداء العام للموظف في جملة أو جملتين",
                  },
                  strengths: {
                    type: "array",
                    items: { type: "string" },
                    description: "نقاط القوة الرئيسية",
                  },
                  improvements: {
                    type: "array",
                    items: { type: "string" },
                    description: "مجالات التحسين المقترحة",
                  },
                  message_evaluations: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        index: { type: "number" },
                        score: { type: "number", description: "تقييم من 1-10" },
                        summary: { type: "string", description: "ملخص قصير للمحادثة" },
                        sentiment: { type: "string", enum: ["positive", "neutral", "negative"] },
                      },
                      required: ["index", "score", "summary", "sentiment"],
                    },
                    description: "تقييم كل محادثة على حدة",
                  },
                },
                required: ["overall_score", "summary", "strengths", "improvements", "message_evaluations"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "evaluate_employee" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "تم تجاوز حد الطلبات، يرجى المحاولة لاحقاً" }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "يرجى إضافة رصيد لاستخدام خدمة الذكاء الاصطناعي" }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error("فشل في الاتصال بالذكاء الاصطناعي");
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    
    if (!toolCall?.function?.arguments) {
      console.error("Invalid AI response:", JSON.stringify(data));
      throw new Error("لم يتم الحصول على تقييم صالح");
    }

    const evaluation = JSON.parse(toolCall.function.arguments);
    console.log("Evaluation completed successfully for:", employee_name);

    return new Response(
      JSON.stringify({ success: true, evaluation }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Evaluation error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "خطأ غير متوقع" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
