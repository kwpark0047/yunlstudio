
-- Allow any authenticated user to insert their own posts
CREATE POLICY "Authenticated users can insert own posts"
ON public.posts FOR INSERT TO authenticated
WITH CHECK (auth.uid() = author_id);

-- Allow users to update their own posts
CREATE POLICY "Users can update own posts"
ON public.posts FOR UPDATE TO authenticated
USING (auth.uid() = author_id)
WITH CHECK (auth.uid() = author_id);

-- Allow users to delete their own posts
CREATE POLICY "Users can delete own posts"
ON public.posts FOR DELETE TO authenticated
USING (auth.uid() = author_id);

-- Drop the old editor-only insert policy
DROP POLICY IF EXISTS "Editors can insert posts" ON public.posts;

-- Drop the old editor-only update policy
DROP POLICY IF EXISTS "Editors can update own posts" ON public.posts;
