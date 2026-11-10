ALTER TABLE public.posts ADD COLUMN IF NOT EXISTS is_notice boolean NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS posts_is_notice_idx ON public.posts (is_notice) WHERE is_notice;
COMMENT ON TABLE public.announcements IS 'DEPRECATED: notices are now board posts with posts.is_notice = true';