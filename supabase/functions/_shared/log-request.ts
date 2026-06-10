import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

export type RequestOutcome =
  | "success"
  | "bad_request"
  | "not_found"
  | "config_error"
  | "upstream_error"
  | "internal_error";

export interface LogEntry {
  endpoint: string;
  ip: string | null;
  user_agent: string | null;
  row_id: string | null;
  outcome: RequestOutcome;
  status_code: number;
  error_code?: string | null;
  request_body?: unknown;
}

export function extractClientIp(req: Request): string | null {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim().slice(0, 64) || null;
  return req.headers.get("x-real-ip")?.slice(0, 64) ?? null;
}

export function getAdminClient(): SupabaseClient {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
}

/**
 * Fire-and-forget audit log write. Never throws. Never logs request bodies.
 */
export async function logRequest(
  admin: SupabaseClient,
  entry: LogEntry,
): Promise<void> {
  try {
    const { error } = await admin.from("edge_request_logs").insert({
      endpoint: entry.endpoint,
      ip: entry.ip,
      user_agent: entry.user_agent ? entry.user_agent.slice(0, 500) : null,
      row_id: entry.row_id,
      outcome: entry.outcome,
      status_code: entry.status_code,
      error_code: entry.error_code ?? null,
      request_body: entry.request_body ?? null,
    });
    if (error) {
      console.error(`[audit-log] insert failed: ${error.message}`);
    }
  } catch (e) {
    console.error(`[audit-log] threw: ${e instanceof Error ? e.message : String(e)}`);
  }
}