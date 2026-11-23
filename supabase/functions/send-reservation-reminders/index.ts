import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { getAdminClient } from "../_shared/log-request.ts";
import { getCallerId, isServiceRole, isStaff } from "../_shared/auth.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const ADMIN_EMAIL = "yunlstudio73@gmail.com";
const ENDPOINT = "send-reservation-reminders";

const safeHtml = (str: string) =>
  String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function buildUserHtml(name: string, sessionLabel: string, participants: number, artworkSize: string, notes: string | null) {
  return `
    <div style="font-family: 'Noto Sans KR', Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 32px 24px; background: #ffffff;">
      <h2 style="margin: 0 0 16px; font-size: 20px; color: #1a1a1a;">⏰ 내일 예약이 있습니다</h2>
      <p style="color: #444; line-height: 1.6;">${safeHtml(name)}님, 연 스튜디오 테라코타 체험 예약이 24시간 뒤로 다가왔습니다. 아래 내용을 다시 확인해 주세요.</p>
      <table style="width: 100%; border-collapse: collapse; font-size: 14px; color: #333; margin-top: 16px;">
        <tr><td style="padding: 10px 0; border-bottom: 1px solid #eee; font-weight: 600; width: 100px;">예약 일시</td><td style="padding: 10px 0; border-bottom: 1px solid #eee;">${safeHtml(sessionLabel)}</td></tr>
        <tr><td style="padding: 10px 0; border-bottom: 1px solid #eee; font-weight: 600;">인원</td><td style="padding: 10px 0; border-bottom: 1px solid #eee;">${safeHtml(String(participants))}명</td></tr>
        <tr><td style="padding: 10px 0; border-bottom: 1px solid #eee; font-weight: 600;">작품 크기</td><td style="padding: 10px 0; border-bottom: 1px solid #eee;">${safeHtml(artworkSize)}</td></tr>
        ${notes ? `<tr><td style="padding: 10px 0; font-weight: 600; vertical-align: top;">안내</td><td style="padding: 10px 0; white-space: pre-wrap;">${safeHtml(notes)}</td></tr>` : ""}
      </table>
      <p style="margin-top: 24px; font-size: 13px; color: #666;">일정 변경이나 취소가 필요하시면 사이트에 로그인 후 <b>내 예약</b> 페이지에서 처리해 주세요.</p>
      <p style="margin-top: 12px; font-size: 12px; color: #999;">연 스튜디오</p>
    </div>
  `;
}

function buildAdminHtml(rows: Array<{ name: string; phone: string; participants: number; sessionLabel: string }>) {
  const items = rows
    .map(
      (r) => `
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #eee;">${safeHtml(r.sessionLabel)}</td>
          <td style="padding: 8px; border-bottom: 1px solid #eee;">${safeHtml(r.name)}</td>
          <td style="padding: 8px; border-bottom: 1px solid #eee;">${safeHtml(r.phone)}</td>
          <td style="padding: 8px; border-bottom: 1px solid #eee;">${safeHtml(String(r.participants))}명</td>
        </tr>`,
    )
    .join("");
  return `
    <div style="font-family: 'Noto Sans KR', Arial, sans-serif; max-width: 640px; margin: 0 auto; padding: 32px 24px; background: #ffffff;">
      <h2 style="margin: 0 0 16px; font-size: 20px; color: #1a1a1a;">⏰ 내일 예약 리마인더 (${rows.length}건)</h2>
      <table style="width: 100%; border-collapse: collapse; font-size: 13px; color: #333;">
        <thead>
          <tr style="background: #f7f7f7;">
            <th style="padding: 8px; text-align: left;">일시</th>
            <th style="padding: 8px; text-align: left;">이름</th>
            <th style="padding: 8px; text-align: left;">연락처</th>
            <th style="padding: 8px; text-align: left;">인원</th>
          </tr>
        </thead>
        <tbody>${items}</tbody>
      </table>
      <p style="margin-top: 24px; font-size: 12px; color: #999;">연 스튜디오 예약 시스템에서 자동 발송된 메일입니다.</p>
    </div>
  `;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const admin = getAdminClient();
  if (!isServiceRole(req) && !(await isStaff(admin, await getCallerId(req)))) {
    return new Response(JSON.stringify({ error: "unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
  let triggeredBy = "cron";
  try {
    const body = await req.clone().json();
    if (body && typeof body.triggered_by === "string") triggeredBy = body.triggered_by.slice(0, 20);
  } catch (_) {
    // no body
  }
  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  if (!LOVABLE_API_KEY) {
    console.error(`[${ENDPOINT}] LOVABLE_API_KEY missing`);
    return new Response(JSON.stringify({ error: "config" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Window: sessions occurring between 23h and 25h from now (KST session_date + start_time treated as-is)
  const now = new Date();
  const from = new Date(now.getTime() + 23 * 60 * 60 * 1000);
  const to = new Date(now.getTime() + 25 * 60 * 60 * 1000);

  // Fetch candidate reservations
  const { data: rows, error } = await admin
    .from("reservations")
    .select(
      "id, name, phone, email, participants, artwork_size, status, reminder_sent_at, session_id, program_sessions(session_date, start_time, end_time, notes)",
    )
    .neq("status", "cancelled")
    .is("reminder_sent_at", null)
    .not("session_id", "is", null);

  if (error) {
    console.error(`[${ENDPOINT}] fetch failed: ${error.message}`);
    return new Response(JSON.stringify({ error: "fetch_failed" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const due: Array<{
    id: string;
    name: string;
    phone: string;
    email: string | null;
    participants: number;
    artwork_size: string;
    sessionLabel: string;
    sessionStart: Date;
    notes: string | null;
  }> = [];

  for (const r of rows ?? []) {
    const s = (r as any).program_sessions as
      | { session_date: string; start_time: string; end_time: string | null; notes: string | null }
      | null;
    if (!s) continue;
    // Interpret session date/time as local (KST). Fallback to plain ISO if TZ unavailable.
    const iso = `${s.session_date}T${s.start_time}+09:00`;
    const sessionStart = new Date(iso);
    if (isNaN(sessionStart.getTime())) continue;
    if (sessionStart < from || sessionStart > to) continue;
    due.push({
      id: r.id as string,
      name: r.name as string,
      phone: r.phone as string,
      email: (r.email as string | null) ?? null,
      participants: (r.participants as number) ?? 1,
      artwork_size: r.artwork_size as string,
      sessionLabel: `${s.session_date} ${String(s.start_time).slice(0, 5)}${s.end_time ? ` – ${String(s.end_time).slice(0, 5)}` : ""}`,
      sessionStart,
      notes: s.notes,
    });
  }

  let sent = 0;
  const adminSummary: Array<{ name: string; phone: string; participants: number; sessionLabel: string }> = [];

  for (const r of due) {
    let outcomeStatus: "sent" | "skipped_no_email" | "failed" = "sent";
    let outcomeError: string | null = null;

    if (r.email) {
      try {
        const res = await fetch("https://api.lovable.dev/v1/emails/send", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${LOVABLE_API_KEY}`,
          },
          body: JSON.stringify({
            to: r.email,
            subject: "[연 스튜디오] 내일 체험 예약 안내",
            html: buildUserHtml(r.name, r.sessionLabel, r.participants, r.artwork_size, r.notes),
            purpose: "transactional",
          }),
        });
        if (!res.ok) {
          const t = await res.text().catch(() => "");
          console.error(`[${ENDPOINT}] user email failed [${res.status}]: ${t.slice(0, 200)}`);
          outcomeStatus = "failed";
          outcomeError = `HTTP ${res.status}: ${t.slice(0, 200)}`;
        }
      } catch (e) {
        console.error(`[${ENDPOINT}] user email threw`, e);
        outcomeStatus = "failed";
        outcomeError = e instanceof Error ? e.message.slice(0, 200) : String(e).slice(0, 200);
      }
    } else {
      outcomeStatus = "skipped_no_email";
    }

    const { error: markError } = await admin
      .from("reservations")
      .update({
        reminder_sent_at: new Date().toISOString(),
        reminder_status: outcomeStatus,
        reminder_error: outcomeError,
      })
      .eq("id", r.id)
      .is("reminder_sent_at", null);

    await admin.from("reservation_reminder_logs").insert({
      reservation_id: r.id,
      status: markError ? "failed" : outcomeStatus,
      error: markError ? `mark_failed: ${markError.message}`.slice(0, 300) : outcomeError,
      recipient_email: r.email,
      session_label: r.sessionLabel,
      triggered_by: triggeredBy,
    });

    if (markError) {
      console.error(`[${ENDPOINT}] mark failed for ${r.id}: ${markError.message}`);
      continue;
    }

    if (outcomeStatus === "sent") {
      sent += 1;
      adminSummary.push({
        name: r.name,
        phone: r.phone,
        participants: r.participants,
        sessionLabel: r.sessionLabel,
      });
    }
  }

  if (adminSummary.length > 0) {
    try {
      await fetch("https://api.lovable.dev/v1/emails/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
        },
        body: JSON.stringify({
          to: ADMIN_EMAIL,
          subject: `[연 스튜디오] 내일 예약 리마인더 (${adminSummary.length}건)`,
          html: buildAdminHtml(adminSummary),
          purpose: "transactional",
        }),
      });
    } catch (e) {
      console.warn(`[${ENDPOINT}] admin summary email failed`, e);
    }
  }

  return new Response(JSON.stringify({ success: true, checked: rows?.length ?? 0, sent }), {
    status: 200,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});