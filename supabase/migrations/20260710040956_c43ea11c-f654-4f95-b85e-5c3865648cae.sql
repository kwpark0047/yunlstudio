ALTER TABLE public.reservations
  ADD COLUMN IF NOT EXISTS reminder_status TEXT,
  ADD COLUMN IF NOT EXISTS reminder_error TEXT;