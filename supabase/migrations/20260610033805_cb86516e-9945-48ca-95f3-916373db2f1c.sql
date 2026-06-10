ALTER TABLE public.edge_request_logs ADD COLUMN request_body jsonb;

CREATE INDEX edge_request_logs_request_body_idx ON public.edge_request_logs USING gin(request_body);