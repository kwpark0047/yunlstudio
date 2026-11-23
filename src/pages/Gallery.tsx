import PotteryStudioIntro from "@/components/seo/PotteryStudioIntro";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Helmet } from "react-helmet-async";
import { Badge } from "@/components/ui/badge";
import PurchaseInquiryForm from "@/components/gallery/PurchaseInquiryForm";
import soldOutStamp from "@/assets/sold-out-stamp.png";

interface Artwork {
  id: string;
  title: string;
  description: string | null;
  image_url: string;
  category_id: string | null;
  artist: string | null;
  year: string | null;
  medium: string | null;
  dimensions: string | null;
  is_featured: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
  is_sold_out?: boolean;
}

interface Category {
  id: string;
  name: string;
  sort_order: number;
}

const Gallery = () => {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedArtwork, setSelectedArtwork] = useState<Artwork | null>(null);

  const { data: categories } = useQuery({
    queryKey: ["gallery-categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("gallery_categories")
        .select("*")
        .order("sort_order");
      if (error) throw error;
      return data as Category[];
    },
  });

  const { data: artworks, isLoading } = useQuery({
    queryKey: ["gallery-artworks"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("gallery_artworks")
        .select("*")
        .order("sort_order");
      if (error) throw error;
      return data as Artwork[];
    },
  });

  const filtered = selectedCategory
    ? artworks?.filter((a) => a.category_id === selectedCategory)
    : artworks;

  const currentIndex = filtered?.findIndex((a) => a.id === selectedArtwork?.id) ?? -1;

  const navigate = (dir: -1 | 1) => {
    if (!filtered || currentIndex < 0) return;
    const next = currentIndex + dir;
    if (next >= 0 && next < filtered.length) {
      setSelectedArtwork(filtered[next]);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Helmet>
        <title>도예 공방 작품 갤러리 — H&O 연 스튜디오</title>
        <meta name="description" content="서울 관악구 도예 공방 H&O 연 스튜디오에서 직접 빚은 도자기와 테라코타 작품을 살펴보고 구매 문의를 남겨 보세요." />
        <link rel="canonical" href="https://yunlstudio.lovable.app/gallery" />
        <meta property="og:url" content="https://yunlstudio.lovable.app/gallery" />
        <meta property="og:title" content="갤러리 — H&O 연 스튜디오" />
      </Helmet>
      <Navbar />
      <main data-section="gallery_preview" className="theme-transition flex-1">
        {/* Hero */}
        <section data-section="hero" className="relative flex items-center justify-center bg-warm/30 py-24 md:py-36">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="text-center"
          >
            <p className="text-xs font-medium uppercase tracking-[0.3em] text-muted-foreground">
              Gallery
            </p>
            <h1 className="mt-4 font-serif text-4xl font-light leading-tight md:text-5xl">
              갤러리
            </h1>
          </motion.div>
        </section>

        {/* Filters */}
        <section className="border-b border-border/50 py-6">
          <div className="container mx-auto flex flex-wrap items-center gap-2 px-4 md:px-8">
            <Button
              variant={selectedCategory === null ? "default" : "ghost"}
              size="sm"
              onClick={() => setSelectedCategory(null)}
              className="text-xs tracking-wide"
            >
              전체
            </Button>
            {categories?.map((cat) => (
              <Button
                key={cat.id}
                variant={selectedCategory === cat.id ? "default" : "ghost"}
                size="sm"
                onClick={() => setSelectedCategory(cat.id)}
                className="text-xs tracking-wide"
              >
                {cat.name}
              </Button>
            ))}
          </div>
        </section>

        {/* Grid */}
        <section className="py-12 md:py-20">
          <div className="container mx-auto px-4 md:px-8">
            {isLoading ? (
              <div className="flex justify-center py-20">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              </div>
            ) : filtered && filtered.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 md:gap-5">
                {filtered.map((artwork, i) => (
                  <motion.div
                    key={artwork.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: i * 0.05 }}
                    className="group cursor-pointer"
                    onClick={() => setSelectedArtwork(artwork)}
                  >
                    <div className="theme-transition aspect-square overflow-hidden rounded-sm bg-warm/40 group-hover:shadow-lg">
                      <div className="relative h-full w-full">
                      <img
                        src={artwork.image_url}
                        alt={artwork.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        loading="lazy"
                      />
                        {artwork.is_sold_out && (
                          <img
                            src={soldOutStamp}
                            alt="Sold Out"
                            className="pointer-events-none absolute left-1/2 top-1/2 w-2/3 max-w-[180px] -translate-x-1/2 -translate-y-1/2 -rotate-12 select-none opacity-90 drop-shadow-md"
                          />
                        )}
                      </div>
                    </div>
                    <p className="mt-3 text-sm font-medium">{artwork.title}</p>
                    {artwork.medium && (
                      <p className="text-xs text-muted-foreground">{artwork.medium}</p>
                    )}
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <p className="font-serif text-lg text-muted-foreground">
                  아직 등록된 작품이 없습니다
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  관리자가 작품을 추가하면 이곳에 표시됩니다
                </p>
              </div>
            )}
          </div>
        </section>
        <PotteryStudioIntro variant="gallery" />
      </main>
      <Footer />

      {/* Modal Viewer */}
      <AnimatePresence>
        {selectedArtwork && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 backdrop-blur-sm p-4"
            onClick={() => setSelectedArtwork(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative flex max-h-[90vh] w-full max-w-5xl flex-col gap-6 md:flex-row"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Close */}
              <button
                onClick={() => setSelectedArtwork(null)}
                aria-label="작품 보기 닫기"
                className="absolute -top-12 right-0 text-muted-foreground hover:text-foreground transition-colors md:top-0 md:-right-12"
              >
                <X className="h-6 w-6" />
              </button>

              {/* Navigation */}
              {currentIndex > 0 && (
                <button
                  onClick={() => navigate(-1)}
                  aria-label="이전 작품 보기"
                  className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-background/80 p-2 text-foreground shadow-md hover:bg-background transition-colors md:-left-14"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}
              {filtered && currentIndex < filtered.length - 1 && (
                <button
                  onClick={() => navigate(1)}
                  aria-label="다음 작품 보기"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-background/80 p-2 text-foreground shadow-md hover:bg-background transition-colors md:-right-14"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}

              {/* Image */}
              <div className="relative flex-1 overflow-hidden rounded-sm">
                <img
                  src={selectedArtwork.image_url}
                  alt={selectedArtwork.title}
                  className="h-full max-h-[60vh] w-full object-contain md:max-h-[80vh]"
                />
                {selectedArtwork.is_sold_out && (
                  <img
                    src={soldOutStamp}
                    alt="Sold Out"
                    className="pointer-events-none absolute left-1/2 top-1/2 w-1/2 max-w-[280px] -translate-x-1/2 -translate-y-1/2 -rotate-12 select-none opacity-90 drop-shadow-lg"
                  />
                )}
              </div>

              {/* Info */}
              <div className="w-full space-y-4 md:w-72">
                <h3 className="font-serif text-2xl font-light">
                  {selectedArtwork.title}
                </h3>
                {selectedArtwork.artist && (
                  <p className="text-sm text-muted-foreground">
                    {selectedArtwork.artist}
                  </p>
                )}
                {selectedArtwork.description && (
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {selectedArtwork.description}
                  </p>
                )}
                <div className="space-y-2 border-t border-border/50 pt-4">
                  {selectedArtwork.medium && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">재료</span>
                      <span>{selectedArtwork.medium}</span>
                    </div>
                  )}
                  {selectedArtwork.dimensions && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">크기</span>
                      <span>{selectedArtwork.dimensions}</span>
                    </div>
                  )}
                  {selectedArtwork.year && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">연도</span>
                      <span>{selectedArtwork.year}</span>
                    </div>
                  )}
                </div>
                <PurchaseInquiryForm
                  artworkTitle={selectedArtwork.title}
                  artworkArtist={selectedArtwork.artist}
                  artworkDimensions={selectedArtwork.dimensions}
                  artworkMedium={selectedArtwork.medium}
                />
                <Button asChild variant="outline" size="sm" className="mt-2 w-full gap-2">
                  <Link to={`/gallery/${selectedArtwork.id}`}>
                    <ExternalLink className="h-4 w-4" />
                    자세히 보기
                  </Link>
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Gallery;
