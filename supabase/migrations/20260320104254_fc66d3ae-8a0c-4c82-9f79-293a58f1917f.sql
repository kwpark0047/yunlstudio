
ALTER TABLE public.posts
  ADD CONSTRAINT posts_title_max_length CHECK (char_length(title) <= 200),
  ADD CONSTRAINT posts_content_max_length CHECK (char_length(content) <= 50000);

ALTER TABLE public.comments
  ADD CONSTRAINT comments_content_max_length CHECK (char_length(content) <= 5000);
