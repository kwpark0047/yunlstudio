CREATE TABLE public.reservation_reminder_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  reservation_id uuid NOT NULL REFERENCES public.reservations(id) ON DELETE CASCADE,
  requested_at timestamp with time zone NOT NULL DEFAULT now(),
  status text NOT NULL,
  error text,
  recipient_email text,
  session_label text,
  triggered_by text NOT NULL DEFAULT 'cron',
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX idx_reminder_logs_reservation ON public.reservation_reminder_logs (reservation_id, requested_at DESC);

GRANT SELECT ON public.reservation_reminder_logs TO authenticated;
GRANT ALL ON public.reservation_reminder_logs TO service_role;

ALTER TABLE public.reservation_reminder_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can view reminder logs"
ON public.reservation_reminder_logs
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'editor'));