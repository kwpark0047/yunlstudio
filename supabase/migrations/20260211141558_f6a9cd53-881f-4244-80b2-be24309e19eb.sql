
-- Studio content blocks (editable by admin)
CREATE TABLE public.studio_content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_key TEXT NOT NULL UNIQUE,
  title TEXT,
  content TEXT,
  image_url TEXT,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.studio_content ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view studio content"
  ON public.studio_content FOR SELECT USING (true);

CREATE POLICY "Admins can insert studio content"
  ON public.studio_content FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update studio content"
  ON public.studio_content FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete studio content"
  ON public.studio_content FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Editors can update studio content"
  ON public.studio_content FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'editor'));

-- Gallery categories
CREATE TABLE public.gallery_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.gallery_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view categories"
  ON public.gallery_categories FOR SELECT USING (true);

CREATE POLICY "Admins can manage categories"
  ON public.gallery_categories FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Gallery artworks
CREATE TABLE public.gallery_artworks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  image_url TEXT NOT NULL,
  category_id UUID REFERENCES public.gallery_categories(id) ON DELETE SET NULL,
  artist TEXT,
  year TEXT,
  medium TEXT,
  dimensions TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.gallery_artworks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view artworks"
  ON public.gallery_artworks FOR SELECT USING (true);

CREATE POLICY "Admins can manage artworks"
  ON public.gallery_artworks FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Editors can insert artworks"
  ON public.gallery_artworks FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'editor'));

CREATE POLICY "Editors can update artworks"
  ON public.gallery_artworks FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'editor'));

-- Triggers for updated_at
CREATE TRIGGER update_studio_content_updated_at
  BEFORE UPDATE ON public.studio_content
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_gallery_artworks_updated_at
  BEFORE UPDATE ON public.gallery_artworks
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Storage bucket for images
INSERT INTO storage.buckets (id, name, public) VALUES ('images', 'images', true);

-- Storage policies
CREATE POLICY "Anyone can view images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'images');

CREATE POLICY "Admins can upload images"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'images' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Editors can upload images"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'images' AND public.has_role(auth.uid(), 'editor'));

CREATE POLICY "Admins can delete images"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'images' AND public.has_role(auth.uid(), 'admin'));

-- Seed studio content
INSERT INTO public.studio_content (section_key, title, content, sort_order) VALUES
  ('philosophy', '스튜디오 철학', '예술은 일상 속에서 피어나는 아름다움입니다. YUN Studio는 전통과 현대를 잇는 공예의 가치를 탐구하며, 손끝에서 시작되는 창작의 즐거움을 나누고자 합니다.', 1),
  ('artist', '아티스트 소개', 'YUN 작가는 도예와 섬유 공예를 중심으로 10년 넘게 작업해왔습니다. 자연에서 영감을 받은 유기적 형태와 따뜻한 질감이 작품의 특징입니다.', 2),
  ('space', '공간 소개', '서울 성수동에 위치한 YUN Studio는 작업실과 전시 공간이 어우러진 복합 문화 공간입니다. 자연광이 풍부한 이곳에서 다양한 워크숍과 전시가 열립니다.', 3);
