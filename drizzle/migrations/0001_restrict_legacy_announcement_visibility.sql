ALTER POLICY "Anyone can view active announcements"
ON public.announcements
TO anon, authenticated
USING (is_active = true);

CREATE POLICY "Staff can view all announcements"
ON public.announcements
FOR SELECT
TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::public.app_role)
  OR public.has_role(auth.uid(), 'editor'::public.app_role)
);