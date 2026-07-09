
CREATE TABLE public.mcp_tool_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tool_name TEXT NOT NULL,
  input JSONB,
  output JSONB,
  is_error BOOLEAN NOT NULL DEFAULT false,
  error_message TEXT,
  duration_ms INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.mcp_tool_logs TO authenticated;
GRANT ALL ON public.mcp_tool_logs TO service_role;

ALTER TABLE public.mcp_tool_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view mcp tool logs"
ON public.mcp_tool_logs
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE INDEX idx_mcp_tool_logs_created_at ON public.mcp_tool_logs (created_at DESC);
CREATE INDEX idx_mcp_tool_logs_tool_name ON public.mcp_tool_logs (tool_name, created_at DESC);
