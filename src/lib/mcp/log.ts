import { createClient } from "@supabase/supabase-js";

type ToolResult = {
  content?: Array<{ type: "text"; text: string }>;
  structuredContent?: Record<string, unknown>;
  isError?: boolean;
};

function adminClient() {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

async function insertLog(entry: {
  tool_name: string;
  input: unknown;
  output: unknown;
  is_error: boolean;
  error_message: string | null;
  duration_ms: number;
}): Promise<void> {
  try {
    const supabase = adminClient();
    await supabase.from("mcp_tool_logs").insert(entry);
  } catch (e) {
    console.error(
      `[mcp-log] failed for ${entry.tool_name}: ${
        e instanceof Error ? e.message : String(e)
      }`,
    );
  }
}

/**
 * Wrap an MCP tool handler so every invocation is persisted to
 * `public.mcp_tool_logs` (tool name, input, result, error, duration).
 */
export function withLogging<TInput>(
  toolName: string,
  handler: (input: TInput) => Promise<ToolResult>,
) {
  return async (input: TInput): Promise<ToolResult> => {
    const startedAt = Date.now();
    try {
      const result = await handler(input);
      const errText = result?.isError
        ? result.content?.find((c) => c.type === "text")?.text ?? null
        : null;
      await insertLog({
        tool_name: toolName,
        input: (input ?? {}) as unknown,
        output: (result?.structuredContent ?? result?.content ?? null) as unknown,
        is_error: Boolean(result?.isError),
        error_message: errText,
        duration_ms: Date.now() - startedAt,
      });
      return result;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      await insertLog({
        tool_name: toolName,
        input: (input ?? {}) as unknown,
        output: null,
        is_error: true,
        error_message: message,
        duration_ms: Date.now() - startedAt,
      });
      throw err;
    }
  };
}