
-- 1) Tighten public INSERT policies (was WITH CHECK true)
DROP POLICY IF EXISTS "Anyone can submit reservations" ON public.reservations;
CREATE POLICY "Anyone can submit reservations"
ON public.reservations
FOR INSERT
TO anon, authenticated
WITH CHECK (
  length(btrim(name)) BETWEEN 1 AND 100
  AND length(btrim(phone)) BETWEEN 4 AND 30
  AND length(btrim(artwork_size)) BETWEEN 1 AND 50
  AND (email IS NULL OR length(email) <= 200)
  AND (message IS NULL OR length(message) <= 2000)
  AND (preferred_date IS NULL OR length(preferred_date) <= 100)
  AND status = 'pending'
);

DROP POLICY IF EXISTS "Anyone can submit inquiries" ON public.inquiries;
CREATE POLICY "Anyone can submit inquiries"
ON public.inquiries
FOR INSERT
TO anon, authenticated
WITH CHECK (
  length(btrim(name)) BETWEEN 1 AND 100
  AND length(btrim(phone)) BETWEEN 4 AND 30
  AND length(btrim(subject)) BETWEEN 1 AND 200
  AND length(btrim(message)) BETWEEN 1 AND 5000
  AND (email IS NULL OR length(email) <= 200)
  AND status = 'pending'
);

-- 2) Block public listing of images bucket (public URLs still serve files)
DROP POLICY IF EXISTS "Anyone can view images" ON storage.objects;

-- 3) Revoke EXECUTE on trigger-only SECURITY DEFINER functions
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM PUBLIC, anon, authenticated;
