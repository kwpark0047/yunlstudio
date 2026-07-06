import { createClient } from "@supabase/supabase-js";
import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";

function anonClient() {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

export default defineTool({
  name: "list_posts",
  title: "Recent bulletin posts",
  description: "Return the most recent published bulletin board posts (notices and news) from Yeon Studio.",
  inputSchema: {
    limit: z.number().int().min(1).max(50).default(10).describe("Max number of posts to return (1-50)."),
    category: z.enum(["notice", "news"]).optional().describe("Filter by category."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ limit, category }) => {
    const supabase = anonClient();
    let query = supabase
      .from("posts")
      .select("id, title, category, created_at, views")
      .order("created_at", { ascending: false })
      .limit(limit ?? 10);
    if (category) query = query.eq("category", category);
    const { data, error } = await query;
    if (error) {
      return { content: [{ type: "text", text: error.message }], isError: true };
    }
    return {
      content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      structuredContent: { posts: data ?? [] },
    };
  },
});