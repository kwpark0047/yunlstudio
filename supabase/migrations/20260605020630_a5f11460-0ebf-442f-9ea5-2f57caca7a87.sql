CREATE TABLE public.theme_presets (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  description text,
  colors jsonb NOT NULL DEFAULT '{}'::jsonb,
  fonts jsonb NOT NULL DEFAULT '{}'::jsonb,
  thumbnail_url text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT ON public.theme_presets TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.theme_presets TO authenticated;
GRANT ALL ON public.theme_presets TO service_role;

ALTER TABLE public.theme_presets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view theme presets"
  ON public.theme_presets FOR SELECT
  USING (true);

CREATE POLICY "Editors can insert theme presets"
  ON public.theme_presets FOR INSERT
  TO authenticated
  WITH CHECK (
    has_role(auth.uid(), 'editor'::app_role) OR has_role(auth.uid(), 'admin'::app_role)
  );

CREATE POLICY "Editors can update theme presets"
  ON public.theme_presets FOR UPDATE
  TO authenticated
  USING (
    has_role(auth.uid(), 'editor'::app_role) OR has_role(auth.uid(), 'admin'::app_role)
  )
  WITH CHECK (
    has_role(auth.uid(), 'editor'::app_role) OR has_role(auth.uid(), 'admin'::app_role)
  );

CREATE POLICY "Admins can delete theme presets"
  ON public.theme_presets FOR DELETE
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_theme_presets_updated_at
  BEFORE UPDATE ON public.theme_presets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();