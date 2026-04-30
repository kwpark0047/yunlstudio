
-- Create site_settings table for storing theme and visual configuration
CREATE TABLE public.site_settings (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  setting_key text NOT NULL UNIQUE,
  setting_value jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_by uuid,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

-- Anyone can read site settings (needed for theme application)
CREATE POLICY "Anyone can view site settings"
ON public.site_settings
FOR SELECT
USING (true);

-- Only admins can modify site settings
CREATE POLICY "Admins can manage site settings"
ON public.site_settings
FOR ALL
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Editors can also update site settings
CREATE POLICY "Editors can update site settings"
ON public.site_settings
FOR UPDATE
USING (public.has_role(auth.uid(), 'editor'));

-- Trigger for updated_at
CREATE TRIGGER update_site_settings_updated_at
BEFORE UPDATE ON public.site_settings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default theme settings
INSERT INTO public.site_settings (setting_key, setting_value) VALUES
('theme', '{
  "mode": "light",
  "colors": {
    "primary": "20 90% 48%",
    "secondary": "0 0% 32%",
    "accent": "47 100% 96%",
    "background": "0 0% 96%",
    "foreground": "0 0% 9%"
  },
  "fonts": {
    "heading": "Noto Serif KR",
    "body": "Noto Sans KR"
  }
}'::jsonb),
('homepage_layout', '{
  "sections": ["hero", "gallery_preview", "studio_preview", "recent_posts"],
  "hero_style": "full"
}'::jsonb);
