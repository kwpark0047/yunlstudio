-- Posts: only editor or admin can insert
DROP POLICY IF EXISTS "Authenticated users can insert own posts" ON public.posts;

CREATE POLICY "Approved users can insert own posts"
ON public.posts
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = author_id
  AND (public.has_role(auth.uid(), 'editor'::app_role) OR public.has_role(auth.uid(), 'admin'::app_role))
);

-- Comments: only editor or admin can insert
DROP POLICY IF EXISTS "Authenticated users can insert comments" ON public.comments;

CREATE POLICY "Approved users can insert comments"
ON public.comments
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = author_id
  AND (public.has_role(auth.uid(), 'editor'::app_role) OR public.has_role(auth.uid(), 'admin'::app_role))
);