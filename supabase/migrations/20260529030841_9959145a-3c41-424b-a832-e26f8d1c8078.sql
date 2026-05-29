
DROP POLICY IF EXISTS "Users can delete own posts" ON public.posts;
CREATE POLICY "Authors with role can delete own posts"
ON public.posts
FOR DELETE
TO authenticated
USING (
  auth.uid() = author_id
  AND (public.has_role(auth.uid(), 'editor') OR public.has_role(auth.uid(), 'admin'))
);

CREATE POLICY "Admins can update images"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'images' AND public.has_role(auth.uid(), 'admin'))
WITH CHECK (bucket_id = 'images' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Editors can update images"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'images' AND public.has_role(auth.uid(), 'editor'))
WITH CHECK (bucket_id = 'images' AND public.has_role(auth.uid(), 'editor'));
