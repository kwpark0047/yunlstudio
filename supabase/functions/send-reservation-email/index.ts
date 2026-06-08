import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const ADMIN_EMAIL = "yunlstudio73@gmail.com";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { id } = await req.json();
    if (!id || typeof id !== "string") {
      return new Response(
        JSON.stringify({ error: "reservation id is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

    const { data: row, error: fetchError } = await admin
      .from("reservations")
      .select("name, phone, email, preferred_date, artwork_size, message")
      .eq("id", id)
      .maybeSingle();

    if (fetchError || !row) {
      return new Response(
        JSON.stringify({ error: "Reservation not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { name, phone, email, preferred_date, artwork_size, message } = row;

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      console.error("LOVABLE_API_KEY is not configured");
      return new Response(
        JSON.stringify({ error: "Email service not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const safeHtml = (str: string) =>
      String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

    const htmlBody = `
      <div style="font-family: 'Noto Sans KR', Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 32px 24px; background: #ffffff;">
        <h2 style="margin: 0 0 24px; font-size: 20px; color: #1a1a1a;">🎨 새 체험 예약이 접수되었습니다</h2>
        <table style="width: 100%; border-collapse: collapse; font-size: 14px; color: #333;">
          <tr><td style="padding: 10px 0; border-bottom: 1px solid #eee; font-weight: 600; width: 100px;">이름</td><td style="padding: 10px 0; border-bottom: 1px solid #eee;">${safeHtml(name)}</td></tr>
          <tr><td style="padding: 10px 0; border-bottom: 1px solid #eee; font-weight: 600;">연락처</td><td style="padding: 10px 0; border-bottom: 1px solid #eee;">${safeHtml(phone)}</td></tr>
          ${email ? `<tr><td style="padding: 10px 0; border-bottom: 1px solid #eee; font-weight: 600;">이메일</td><td style="padding: 10px 0; border-bottom: 1px solid #eee;">${safeHtml(email)}</td></tr>` : ""}
          ${preferred_date ? `<tr><td style="padding: 10px 0; border-bottom: 1px solid #eee; font-weight: 600;">희망 일시</td><td style="padding: 10px 0; border-bottom: 1px solid #eee;">${safeHtml(preferred_date)}</td></tr>` : ""}
          <tr><td style="padding: 10px 0; border-bottom: 1px solid #eee; font-weight: 600;">작품 크기</td><td style="padding: 10px 0; border-bottom: 1px solid #eee;">${safeHtml(artwork_size)}</td></tr>
          ${message ? `<tr><td style="padding: 10px 0; font-weight: 600; vertical-align: top;">요청사항</td><td style="padding: 10px 0; white-space: pre-wrap;">${safeHtml(message)}</td></tr>` : ""}
        </table>
        <p style="margin-top: 24px; font-size: 12px; color: #999;">연 스튜디오 예약 시스템에서 자동 발송된 메일입니다.</p>
      </div>
    `;

    const emailRes = await fetch("https://api.lovable.dev/v1/emails/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
      },
      body: JSON.stringify({
        to: ADMIN_EMAIL,
        subject: `[연 스튜디오] 새 체험 예약 - ${String(name).replace(/[\r\n]/g, " ").slice(0, 80)}`,
        html: htmlBody,
        purpose: "transactional",
      }),
    });

    if (!emailRes.ok) {
      const errText = await emailRes.text();
      console.error(`Email API failed [${emailRes.status}]: ${errText}`);
      return new Response(
        JSON.stringify({ success: false, error: "Email sending failed" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    await emailRes.text();

    return new Response(
      JSON.stringify({ success: true }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ success: false, error: msg }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
