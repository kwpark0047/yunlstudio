
-- Program sessions
CREATE TABLE public.program_sessions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_date date NOT NULL,
  start_time time NOT NULL,
  end_time time,
  capacity integer NOT NULL DEFAULT 4 CHECK (capacity >= 1 AND capacity <= 50),
  notes text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.program_sessions TO anon, authenticated;
GRANT ALL ON public.program_sessions TO service_role;

ALTER TABLE public.program_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active sessions"
  ON public.program_sessions FOR SELECT
  USING (is_active = true OR public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'editor'::app_role));

CREATE POLICY "Editors can insert sessions"
  ON public.program_sessions FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'editor'::app_role));

CREATE POLICY "Editors can update sessions"
  ON public.program_sessions FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'editor'::app_role));

CREATE POLICY "Admins can delete sessions"
  ON public.program_sessions FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER trg_program_sessions_updated_at
  BEFORE UPDATE ON public.program_sessions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Reservations enhancements
ALTER TABLE public.reservations
  ADD COLUMN session_id uuid REFERENCES public.program_sessions(id) ON DELETE SET NULL,
  ADD COLUMN user_id uuid,
  ADD COLUMN participants integer NOT NULL DEFAULT 1 CHECK (participants >= 1 AND participants <= 10);

CREATE INDEX idx_reservations_session ON public.reservations(session_id);
CREATE INDEX idx_reservations_user ON public.reservations(user_id);

-- Allow logged-in users to view + cancel their own reservations
CREATE POLICY "Users can view own reservations"
  ON public.reservations FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can cancel own pending reservations"
  ON public.reservations FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid() AND status IN ('pending','confirmed'))
  WITH CHECK (user_id = auth.uid() AND status IN ('pending','cancelled'));

-- Capacity enforcement trigger
CREATE OR REPLACE FUNCTION public.enforce_session_capacity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  cap integer;
  booked integer;
BEGIN
  IF NEW.session_id IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.status = 'cancelled' THEN
    RETURN NEW;
  END IF;

  SELECT capacity INTO cap FROM public.program_sessions WHERE id = NEW.session_id;
  IF cap IS NULL THEN
    RAISE EXCEPTION 'Invalid session';
  END IF;

  SELECT COALESCE(SUM(participants), 0) INTO booked
  FROM public.reservations
  WHERE session_id = NEW.session_id
    AND status <> 'cancelled'
    AND (TG_OP = 'INSERT' OR id <> NEW.id);

  IF booked + NEW.participants > cap THEN
    RAISE EXCEPTION '선택하신 세션의 잔여 자리가 부족합니다.' USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_enforce_session_capacity
  BEFORE INSERT OR UPDATE ON public.reservations
  FOR EACH ROW EXECUTE FUNCTION public.enforce_session_capacity();

-- Function to get available sessions with remaining capacity
CREATE OR REPLACE FUNCTION public.get_available_sessions(from_date date DEFAULT CURRENT_DATE)
RETURNS TABLE (
  id uuid,
  session_date date,
  start_time time,
  end_time time,
  capacity integer,
  notes text,
  booked integer,
  remaining integer
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    s.id, s.session_date, s.start_time, s.end_time, s.capacity, s.notes,
    COALESCE((SELECT SUM(r.participants)::int FROM public.reservations r
              WHERE r.session_id = s.id AND r.status <> 'cancelled'), 0) AS booked,
    s.capacity - COALESCE((SELECT SUM(r.participants)::int FROM public.reservations r
              WHERE r.session_id = s.id AND r.status <> 'cancelled'), 0) AS remaining
  FROM public.program_sessions s
  WHERE s.is_active = true AND s.session_date >= from_date
  ORDER BY s.session_date, s.start_time;
$$;

GRANT EXECUTE ON FUNCTION public.get_available_sessions(date) TO anon, authenticated;

-- Update the anon insert policy to also allow authenticated users with user_id = auth.uid() OR null
DROP POLICY IF EXISTS "Anyone can submit reservations" ON public.reservations;

CREATE POLICY "Anyone can submit reservations"
  ON public.reservations FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    length(btrim(name)) BETWEEN 1 AND 100
    AND length(btrim(phone)) BETWEEN 4 AND 30
    AND length(btrim(artwork_size)) BETWEEN 1 AND 50
    AND (email IS NULL OR length(email) <= 200)
    AND (message IS NULL OR length(message) <= 2000)
    AND (preferred_date IS NULL OR length(preferred_date) <= 100)
    AND status = 'pending'
    AND participants BETWEEN 1 AND 10
    AND (user_id IS NULL OR user_id = auth.uid())
  );
