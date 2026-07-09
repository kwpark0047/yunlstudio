
-- Backfill: replace any email-like author_name with local part / display name
UPDATE public.posts p
SET author_name = COALESCE(
  NULLIF(pr.display_name, ''),
  split_part(p.author_name, '@', 1)
)
FROM public.profiles pr
WHERE pr.user_id = p.author_id
  AND p.author_name LIKE '%@%';

UPDATE public.posts
SET author_name = split_part(author_name, '@', 1)
WHERE author_name LIKE '%@%';

-- Update the new-user handler so profiles.display_name never falls back to full email
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (user_id, display_name)
  VALUES (
    NEW.id,
    COALESCE(
      NULLIF(NEW.raw_user_meta_data->>'display_name', ''),
      split_part(NEW.email, '@', 1)
    )
  );

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user');

  RETURN NEW;
END;
$function$;
