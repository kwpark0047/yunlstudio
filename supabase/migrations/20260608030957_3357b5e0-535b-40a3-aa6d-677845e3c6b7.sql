
CREATE TABLE public.edge_request_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  endpoint text NOT NULL,
  ip text,
  user_agent text,
  row_id uuid,
  outcome text NOT NULL,
  status_code integer,
  error_code text
);

CREATE INDEX edge_request_logs_created_at_idx ON public.edge_request_logs (created_at DESC);
CREATE INDEX edge_request_logs_endpoint_idx ON public.edge_request_logs (endpoint, created_at DESC);
CREATE INDEX edge_request_logs_ip_idx ON public.edge_request_logs (ip, created_at DESC);

GRANT SELECT ON public.edge_request_logs TO authenticated;
GRANT ALL ON public.edge_request_logs TO service_role;

ALTER TABLE public.edge_request_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view edge request logs"
  ON public.edge_request_logs
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete edge request logs"
  ON public.edge_request_logs
  FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));
