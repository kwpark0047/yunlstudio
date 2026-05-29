
DROP POLICY IF EXISTS "Users can update own posts" ON public.posts;
CREATE POLICY "Authors with role can update own posts"
ON public.posts
FOR UPDATE
TO authenticated
USING (
  auth.uid() = author_id
  AND (public.has_role(auth.uid(), 'editor') OR public.has_role(auth.uid(), 'admin'))
)
WITH CHECK (
  auth.uid() = author_id
  AND (public.has_role(auth.uid(), 'editor') OR public.has_role(auth.uid(), 'admin'))
);
