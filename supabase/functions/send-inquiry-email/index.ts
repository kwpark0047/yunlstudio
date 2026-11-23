import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import {
  extractClientIp,
  getAdminClient,
  logRequest,
  type RequestOutcome,
} from "../_shared/log-request.ts";
import { alreadySent, FRESH_WINDOW_MS } from "../_shared/auth.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const ADMIN_EMAIL = "yunlstudio73@gmail.com";
const ENDPOINT = "send-inquiry-email";
const GENERIC_ERROR = "요청을 처리할 수 없습니다.";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const ip = extractClientIp(req);
  const userAgent = req.headers.get("user-agent");
  const admin = getAdminClient();
  let rowId: string | null = null;
  let requestBody: Record<string, unknown> | null = null;

  const respond = async (
    status: number,
    body: Record<string, unknown>,
    outcome: RequestOutcome,
    errorCode?: string,
  ) => {
    await logRequest(admin, {
      endpoint: ENDPOINT,
      ip,
      user_agent: userAgent,
      row_id: rowId,
      outcome,
      status_code: status,
      error_code: errorCode ?? null,
      request_body: requestBody,
    });
    return new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  };

  try {
    requestBody = await req.json();
    const { id } = requestBody;
    if (!id || typeof id !== "string") {
      return await respond(
        400,
        { error: "잘못된 요청입니다." },
        "bad_request",
        "missing_id",
      );
    }
    rowId = id;
    requestBody = { id };

    const { data: row, error: fetchError } = await admin
      .from("inquiries")
      .select("created_at, name, phone, email, subject, message")
      .eq("id", id)
      .maybeSingle();

    if (fetchError || !row) {
      if (fetchError) console.error(`[${ENDPOINT}] db fetch failed: ${fetchError.message}`);
      return await respond(
        404,
        { error: "문의를 찾을 수 없습니다." },
        "not_found",
        "row_not_found",
      );
    }

    const fresh = Date.now() - new Date((row as any).created_at).getTime() < FRESH_WINDOW_MS;
    if (!fresh || await alreadySent(admin, ENDPOINT, id)) {
      return await respond(403, { error: GENERIC_ERROR }, "bad_request", "forbidden");
    }

    const { name, phone, email, subject, message } = row;

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      console.error(`[${ENDPOINT}] LOVABLE_API_KEY missing`);
      return await respond(
        500,
        { error: GENERIC_ERROR },
        "config_error",
        "missing_api_key",
      );
    }

    const safeHtml = (str: string) =>
      String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const safeSubject = String(subject).replace(/[\r\n]/g, " ").slice(0, 150);
    const isPurchase = /구매문의/.test(safeSubject);
    const headline = isPurchase
      ? "🛍️ 새 구매 문의가 접수되었습니다"
      : "💬 새 문의가 접수되었습니다";

    const htmlBody = `
      <div style="font-family: 'Noto Sans KR', Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 32px 24px; background: #ffffff;">
        <h2 style="margin: 0 0 24px; font-size: 20px; color: #1a1a1a;">${headline}</h2>
        <table style="width: 100%; border-collapse: collapse; font-size: 14px; color: #333;">
          <tr><td style="padding: 10px 0; border-bottom: 1px solid #eee; font-weight: 600; width: 100px;">이름</td><td style="padding: 10px 0; border-bottom: 1px solid #eee;">${safeHtml(name)}</td></tr>
          <tr><td style="padding: 10px 0; border-bottom: 1px solid #eee; font-weight: 600;">연락처</td><td style="padding: 10px 0; border-bottom: 1px solid #eee;">${safeHtml(phone)}</td></tr>
          ${email ? `<tr><td style="padding: 10px 0; border-bottom: 1px solid #eee; font-weight: 600;">이메일</td><td style="padding: 10px 0; border-bottom: 1px solid #eee;">${safeHtml(email)}</td></tr>` : ""}
          <tr><td style="padding: 10px 0; border-bottom: 1px solid #eee; font-weight: 600;">제목</td><td style="padding: 10px 0; border-bottom: 1px solid #eee;">${safeHtml(subject)}</td></tr>
          <tr><td style="padding: 10px 0; font-weight: 600; vertical-align: top;">문의 내용</td><td style="padding: 10px 0; white-space: pre-wrap;">${safeHtml(message)}</td></tr>
        </table>
        <p style="margin-top: 24px; font-size: 12px; color: #999;">연 스튜디오 문의 시스템에서 자동 발송된 메일입니다.</p>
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
        subject: `[연 스튜디오 문의] ${safeSubject}`,
        html: htmlBody,
        purpose: "transactional",
      }),
    });

    if (!emailRes.ok) {
      const errText = await emailRes.text().catch(() => "");
      console.error(`[${ENDPOINT}] email API [${emailRes.status}]: ${errText.slice(0, 300)}`);
      return await respond(
        502,
        { success: false, error: GENERIC_ERROR },
        "upstream_error",
        `email_api_${emailRes.status}`,
      );
    }
    await emailRes.text();

    return await respond(200, { success: true }, "success");
  } catch (error) {
    console.error(`[${ENDPOINT}] unhandled:`, error);
    return await respond(
      500,
      { success: false, error: GENERIC_ERROR },
      "internal_error",
      "unhandled_exception",
    );
  }
});
