import { createClient } from "@supabase/supabase-js";
import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { withLogging } from "../log";

export default defineTool({
  name: "list_artworks",
  title: "Gallery artworks",
  description: "List gallery artworks from Yeon Studio, optionally filtered by category.",
  inputSchema: {
    limit: z.number().int().min(1).max(50).default(12).describe("Max number of artworks to return (1-50)."),
    category_name: z.string().optional().describe("Filter by gallery category name."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: withLogging<{ limit?: number; category_name?: string }>("list_artworks", async ({ limit, category_name }) => {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_ANON_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    let query = supabase
      .from("gallery_artworks")
      .select("id, title, description, image_url, price, is_sold, created_at, gallery_categories(name)")
      .order("created_at", { ascending: false })
      .limit(limit ?? 12);
    if (category_name) {
      query = query.eq("gallery_categories.name", category_name);
    }
    const { data, error } = await query;
    if (error) {
      return { content: [{ type: "text", text: error.message }], isError: true };
    }
    return {
      content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      structuredContent: { artworks: data ?? [] },
    };
  }),
});