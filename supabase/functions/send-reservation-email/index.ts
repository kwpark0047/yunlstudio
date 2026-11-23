import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import {
  extractClientIp,
  getAdminClient,
  logRequest,
  type RequestOutcome,
} from "../_shared/log-request.ts";
import { alreadySent, FRESH_WINDOW_MS, getCallerId, isStaff } from "../_shared/auth.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const ADMIN_EMAIL = "yunlstudio73@gmail.com";
const ENDPOINT = "send-reservation-email";
const GENERIC_ERROR = "요청을 처리할 수 없습니다.";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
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
    const { id, type } = requestBody as { id?: unknown; type?: unknown };
    if (!id || typeof id !== "string") {
      return await respond(400, { error: "잘못된 요청입니다." }, "bad_request", "missing_id");
    }
    rowId = id;
    const emailType: "created" | "cancelled" = type === "cancelled" ? "cancelled" : "created";
    requestBody = { id, type: emailType };

    const { data: row, error: fetchError } = await admin
      .from("reservations")
      .select("user_id, status, created_at, name, phone, email, preferred_date, artwork_size, message, participants, session_id, program_sessions(session_date, start_time, end_time, notes)")
      .eq("id", id)
      .maybeSingle();

    if (fetchError || !row) {
      if (fetchError) console.error(`[${ENDPOINT}] db fetch failed: ${fetchError.message}`);
      return await respond(
        404,
        { error: "예약을 찾을 수 없습니다." },
        "not_found",
        "row_not_found",
      );
    }

    // Authorization: only the owner/staff, and only once per event
    const callerId = await getCallerId(req);
    const staff = await isStaff(admin, callerId);
    const r = row as any;
    const isOwner = !!r.user_id && r.user_id === callerId;
    let allowed = false;
    if (emailType === "cancelled") {
      allowed = r.status === "cancelled" && (isOwner || staff);
    } else {
      const fresh = Date.now() - new Date(r.created_at).getTime() < FRESH_WINDOW_MS;
      allowed = staff || (fresh && (r.user_id ? isOwner : true));
    }
    if (!allowed || (!staff && await alreadySent(admin, ENDPOINT, id, emailType))) {
      return await respond(403, { error: GENERIC_ERROR }, "bad_request", "forbidden");
    }

    const { name, phone, email, preferred_date, artwork_size, message, participants } = row as any;
    const session = (row as any).program_sessions as
      | { session_date: string; start_time: string; end_time: string | null; notes: string | null }
      | null;
    const sessionLabel = session
      ? `${session.session_date} ${String(session.start_time).slice(0, 5)}${session.end_time ? ` – ${String(session.end_time).slice(0, 5)}` : ""}`
      : preferred_date || "일정 협의";

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      console.error(`[${ENDPOINT}] LOVABLE_API_KEY missing`);
      return await respond(500, { error: GENERIC_ERROR }, "config_error", "missing_api_key");
    }

    const safeHtml = (str: string) =>
      String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

    const htmlBody = emailType === "cancelled" ? `
      <div style="font-family: 'Noto Sans KR', Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 32px 24px; background: #ffffff;">
        <h2 style="margin: 0 0 24px; font-size: 20px; color: #1a1a1a;">🗓 예약이 취소되었습니다</h2>
        <table style="width: 100%; border-collapse: collapse; font-size: 14px; color: #333;">
          <tr><td style="padding: 10px 0; border-bottom: 1px solid #eee; font-weight: 600; width: 100px;">이름</td><td style="padding: 10px 0; border-bottom: 1px solid #eee;">${safeHtml(name)}</td></tr>
          <tr><td style="padding: 10px 0; border-bottom: 1px solid #eee; font-weight: 600;">연락처</td><td style="padding: 10px 0; border-bottom: 1px solid #eee;">${safeHtml(phone)}</td></tr>
          ${email ? `<tr><td style="padding: 10px 0; border-bottom: 1px solid #eee; font-weight: 600;">이메일</td><td style="padding: 10px 0; border-bottom: 1px solid #eee;">${safeHtml(email)}</td></tr>` : ""}
          <tr><td style="padding: 10px 0; border-bottom: 1px solid #eee; font-weight: 600;">예약 일시</td><td style="padding: 10px 0; border-bottom: 1px solid #eee;">${safeHtml(sessionLabel)}</td></tr>
          <tr><td style="padding: 10px 0; border-bottom: 1px solid #eee; font-weight: 600;">인원</td><td style="padding: 10px 0; border-bottom: 1px solid #eee;">${safeHtml(String(participants ?? 1))}명</td></tr>
        </table>
        <p style="margin-top: 24px; font-size: 12px; color: #999;">연 스튜디오 예약 시스템에서 자동 발송된 메일입니다.</p>
      </div>
    ` : `
      <div style="font-family: 'Noto Sans KR', Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 32px 24px; background: #ffffff;">
        <h2 style="margin: 0 0 24px; font-size: 20px; color: #1a1a1a;">🎨 새 체험 예약이 접수되었습니다</h2>
        <table style="width: 100%; border-collapse: collapse; font-size: 14px; color: #333;">
          <tr><td style="padding: 10px 0; border-bottom: 1px solid #eee; font-weight: 600; width: 100px;">이름</td><td style="padding: 10px 0; border-bottom: 1px solid #eee;">${safeHtml(name)}</td></tr>
          <tr><td style="padding: 10px 0; border-bottom: 1px solid #eee; font-weight: 600;">연락처</td><td style="padding: 10px 0; border-bottom: 1px solid #eee;">${safeHtml(phone)}</td></tr>
          ${email ? `<tr><td style="padding: 10px 0; border-bottom: 1px solid #eee; font-weight: 600;">이메일</td><td style="padding: 10px 0; border-bottom: 1px solid #eee;">${safeHtml(email)}</td></tr>` : ""}
          <tr><td style="padding: 10px 0; border-bottom: 1px solid #eee; font-weight: 600;">예약 일시</td><td style="padding: 10px 0; border-bottom: 1px solid #eee;">${safeHtml(sessionLabel)}</td></tr>
          <tr><td style="padding: 10px 0; border-bottom: 1px solid #eee; font-weight: 600;">인원</td><td style="padding: 10px 0; border-bottom: 1px solid #eee;">${safeHtml(String(participants ?? 1))}명</td></tr>
          <tr><td style="padding: 10px 0; border-bottom: 1px solid #eee; font-weight: 600;">작품 크기</td><td style="padding: 10px 0; border-bottom: 1px solid #eee;">${safeHtml(artwork_size)}</td></tr>
          ${message ? `<tr><td style="padding: 10px 0; font-weight: 600; vertical-align: top;">요청사항</td><td style="padding: 10px 0; white-space: pre-wrap;">${safeHtml(message)}</td></tr>` : ""}
        </table>
        <p style="margin-top: 24px; font-size: 12px; color: #999;">연 스튜디오 예약 시스템에서 자동 발송된 메일입니다.</p>
      </div>
    `;

    const userHtml = emailType === "cancelled" ? `
      <div style="font-family: 'Noto Sans KR', Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 32px 24px; background: #ffffff;">
        <h2 style="margin: 0 0 16px; font-size: 20px; color: #1a1a1a;">예약이 취소되었습니다</h2>
        <p style="color: #444; line-height: 1.6;">${safeHtml(name)}님, 아래 예약이 정상적으로 취소되었습니다. 다시 방문해 주시길 기다리겠습니다.</p>
        <table style="width: 100%; border-collapse: collapse; font-size: 14px; color: #333; margin-top: 16px;">
          <tr><td style="padding: 10px 0; border-bottom: 1px solid #eee; font-weight: 600; width: 100px;">예약 일시</td><td style="padding: 10px 0; border-bottom: 1px solid #eee;">${safeHtml(sessionLabel)}</td></tr>
          <tr><td style="padding: 10px 0; border-bottom: 1px solid #eee; font-weight: 600;">인원</td><td style="padding: 10px 0; border-bottom: 1px solid #eee;">${safeHtml(String(participants ?? 1))}명</td></tr>
          <tr><td style="padding: 10px 0; border-bottom: 1px solid #eee; font-weight: 600;">작품 크기</td><td style="padding: 10px 0; border-bottom: 1px solid #eee;">${safeHtml(artwork_size)}</td></tr>
        </table>
        <p style="margin-top: 24px; font-size: 13px; color: #666;">새로 예약을 원하시면 프로그램 페이지에서 다시 신청해 주세요.</p>
        <p style="margin-top: 12px; font-size: 12px; color: #999;">연 스튜디오</p>
      </div>
    ` : `
      <div style="font-family: 'Noto Sans KR', Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 32px 24px; background: #ffffff;">
        <h2 style="margin: 0 0 16px; font-size: 20px; color: #1a1a1a;">✨ 예약이 접수되었습니다</h2>
        <p style="color: #444; line-height: 1.6;">${safeHtml(name)}님, 연 스튜디오 테라코타 체험 예약을 신청해 주셔서 감사합니다. 아래 내용으로 접수되었으며, 확정 안내를 곧 드리겠습니다.</p>
        <table style="width: 100%; border-collapse: collapse; font-size: 14px; color: #333; margin-top: 16px;">
          <tr><td style="padding: 10px 0; border-bottom: 1px solid #eee; font-weight: 600; width: 100px;">예약 일시</td><td style="padding: 10px 0; border-bottom: 1px solid #eee;">${safeHtml(sessionLabel)}</td></tr>
          <tr><td style="padding: 10px 0; border-bottom: 1px solid #eee; font-weight: 600;">인원</td><td style="padding: 10px 0; border-bottom: 1px solid #eee;">${safeHtml(String(participants ?? 1))}명</td></tr>
          <tr><td style="padding: 10px 0; border-bottom: 1px solid #eee; font-weight: 600;">작품 크기</td><td style="padding: 10px 0; border-bottom: 1px solid #eee;">${safeHtml(artwork_size)}</td></tr>
          ${message ? `<tr><td style="padding: 10px 0; font-weight: 600; vertical-align: top;">요청사항</td><td style="padding: 10px 0; white-space: pre-wrap;">${safeHtml(message)}</td></tr>` : ""}
        </table>
        <p style="margin-top: 24px; font-size: 13px; color: #666;">예약 내역은 사이트에 로그인 후 <b>내 예약</b> 페이지에서 확인·취소할 수 있습니다.</p>
        <p style="margin-top: 12px; font-size: 12px; color: #999;">연 스튜디오</p>
      </div>
    `;

    const adminSubject = emailType === "cancelled"
      ? `[연 스튜디오] 예약 취소 - ${String(name).replace(/[\r\n]/g, " ").slice(0, 80)}`
      : `[연 스튜디오] 새 체험 예약 - ${String(name).replace(/[\r\n]/g, " ").slice(0, 80)}`;
    const userSubject = emailType === "cancelled"
      ? "[연 스튜디오] 예약이 취소되었습니다"
      : "[연 스튜디오] 체험 예약이 접수되었습니다";

    const emailRes = await fetch("https://api.lovable.dev/v1/emails/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
      },
      body: JSON.stringify({
        to: ADMIN_EMAIL,
        subject: adminSubject,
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

    // Send confirmation to user (best-effort)
    if (email) {
      try {
        await fetch("https://api.lovable.dev/v1/emails/send", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${LOVABLE_API_KEY}`,
          },
          body: JSON.stringify({
            to: email,
            subject: userSubject,
            html: userHtml,
            purpose: "transactional",
          }),
        });
      } catch (e) {
        console.warn(`[${ENDPOINT}] user confirmation email failed`, e);
      }
    }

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
