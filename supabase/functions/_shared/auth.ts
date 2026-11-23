import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

/** Returns the caller's user id from a valid JWT, or null. */
export async function getCallerId(req: Request): Promise<string | null> {
  const auth = req.headers.get("authorization") ?? "";
  if (!auth.toLowerCase().startsWith("bearer ")) return null;
  const token = auth.slice(7).trim();
  const client = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data, error } = await client.auth.getClaims(token);
  if (error || !data?.claims?.sub || data.claims.role !== "authenticated") return null;
  return data.claims.sub as string;
}

export function isServiceRole(req: Request): boolean {
  const auth = req.headers.get("authorization") ?? "";
  const token = auth.replace(/^bearer\s+/i, "").trim();
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  return !!token && !!key && token === key;
}

export async function isStaff(admin: SupabaseClient, userId: string | null): Promise<boolean> {
  if (!userId) return false;
  const { data } = await admin.from("user_roles").select("role").eq("user_id", userId).in("role", ["admin", "editor"]);
  return (data?.length ?? 0) > 0;
}

/** True if a successful send for this endpoint+row (+optional type) was already logged. */
export async function alreadySent(admin: SupabaseClient, endpoint: string, rowId: string, type?: string): Promise<boolean> {
  let q = admin.from("edge_request_logs").select("id").eq("endpoint", endpoint).eq("row_id", rowId).eq("outcome", "success");
  if (type) q = q.eq("request_body->>type", type);
  const { data } = await q.limit(1);
  return (data?.length ?? 0) > 0;
}

export const FRESH_WINDOW_MS = 15 * 60 * 1000;
