import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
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

const ArtworkDetail = () => {
  const { id } = useParams<{ id: string }>();

  const { data: artwork, isLoading } = useQuery({
    queryKey: ["artwork", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("gallery_artworks")
        .select("*, gallery_categories(name)")
        .eq("id", id!)
        .maybeSingle();
      if (error) throw error;
      return data as Artwork | null;
    },
    enabled: !!id,
  });

  const { data: related } = useQuery({
    queryKey: ["artwork-related", artwork?.category_id, artwork?.id],
    queryFn: async () => {
      const query = supabase
        .from("gallery_artworks")
        .select("*")
        .neq("id", artwork!.id)
        .order("sort_order")
        .limit(4);
      if (artwork?.category_id) query.eq("category_id", artwork.category_id);
      const { data, error } = await query;
      if (error) throw error;
      return data as Artwork[];
    },
    enabled: !!artwork,
  });

  const { data: siblings } = useQuery({
    queryKey: ["artwork-siblings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("gallery_artworks")
        .select("id, sort_order")
        .order("sort_order");
      if (error) throw error;
      return data as { id: string; sort_order: number }[];
    },
  });

  const idx = siblings?.findIndex((s) => s.id === id) ?? -1;
  const prevId = idx > 0 ? siblings![idx - 1].id : null;
  const nextId = siblings && idx >= 0 && idx < siblings.length - 1 ? siblings[idx + 1].id : null;

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!artwork) {
    return (
      <div className="flex min-h-screen flex-col">
        <Navbar />
        <main className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-24 text-center">
          <p className="font-serif text-2xl">작품을 찾을 수 없습니다</p>
          <Button asChild variant="outline">
            <Link to="/gallery">갤러리로 돌아가기</Link>
          </Button>
        </main>
        <Footer />
      </div>
    );
  }

  const canonical = `https://yunlstudio.lovable.app/gallery/${artwork.id}`;
  const description =
    artwork.description?.slice(0, 155) ??
    `${artwork.title}${artwork.artist ? ` · ${artwork.artist}` : ""} — H&O 연 스튜디오 작품 상세 정보와 구매 문의.`;

  const STUDIO = "H&O 연 스튜디오";
  const categoryName = (artwork as Artwork & { gallery_categories?: { name: string } | null }).gallery_categories?.name ?? null;
  const keywords = [artwork.title, artwork.artist, categoryName, artwork.medium, STUDIO, "도예 공방", "도자기 공방", "서울 도자기 공방", "핸드메이드 도자기"]
    .filter(Boolean)
    .join(", ");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "VisualArtwork",
    name: artwork.title,
    image: artwork.image_url,
    description: artwork.description ?? undefined,
    artMedium: artwork.medium ?? undefined,
    artform: artwork.medium ?? undefined,
    creator: artwork.artist ? { "@type": "Person", name: artwork.artist } : undefined,
    dateCreated: artwork.year ?? undefined,
    url: canonical,
    genre: categoryName ?? undefined,
    keywords,
    publisher: { "@type": "LocalBusiness", name: STUDIO, url: "https://yunlstudio.lovable.app/" },
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Helmet>
        <title>{`${artwork.title} — H&O 연 스튜디오`}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={canonical} />
        <meta property="og:title" content={`${artwork.title} — H&O 연 스튜디오`} />
        <meta property="og:description" content={description} />
        <meta property="og:image" content={artwork.image_url} />
        <meta property="og:url" content={canonical} />
        <meta property="og:type" content="article" />
        <meta property="og:site_name" content={STUDIO} />
        <meta name="keywords" content={keywords} />
        {artwork.artist && <meta name="author" content={artwork.artist} />}
        {artwork.artist && <meta property="article:author" content={artwork.artist} />}
        {categoryName && <meta property="article:section" content={categoryName} />}
        <meta property="article:publisher" content={STUDIO} />
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      </Helmet>
      <Navbar />
      <main className="flex-1 pt-24 md:pt-32">
        <div className="container mx-auto px-4 md:px-8">
          {/* Breadcrumb */}
          <nav aria-label="breadcrumb" className="mb-6 text-xs tracking-wide text-muted-foreground">
            <Link to="/" className="hover:text-foreground">홈</Link>
            <span className="mx-2">/</span>
            <Link to="/gallery" className="hover:text-foreground">갤러리</Link>
            <span className="mx-2">/</span>
            <span className="text-foreground">{artwork.title}</span>
          </nav>

          <div className="grid gap-10 md:grid-cols-[1.4fr_1fr] md:gap-14">
            {/* Image */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="relative overflow-hidden rounded-sm bg-warm/30"
            >
              <img
                src={artwork.image_url}
                alt={artwork.title}
                className="h-auto w-full object-contain"
              />
              {artwork.is_sold_out && (
                <img
                  src={soldOutStamp}
                  alt="Sold Out"
                  className="pointer-events-none absolute left-1/2 top-1/2 w-1/2 max-w-[280px] -translate-x-1/2 -translate-y-1/2 -rotate-12 select-none opacity-90 drop-shadow-lg"
                />
              )}
            </motion.div>

            {/* Info */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="space-y-6"
            >
              <div className="space-y-2">
                {artwork.is_featured && (
                  <Badge variant="secondary" className="text-[10px] tracking-widest">
                    FEATURED
                  </Badge>
                )}
                <h1 className="font-serif text-3xl font-light leading-tight md:text-4xl">
                  {artwork.title}
                </h1>
                {artwork.artist && (
                  <p className="text-sm text-muted-foreground">{artwork.artist}</p>
                )}
              </div>

              {artwork.description && (
                <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                  {artwork.description}
                </p>
              )}

              <dl className="space-y-2 border-t border-border/50 pt-5 text-sm">
                {artwork.medium && (
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">재료</dt>
                    <dd>{artwork.medium}</dd>
                  </div>
                )}
                {artwork.dimensions && (
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">크기</dt>
                    <dd>{artwork.dimensions}</dd>
                  </div>
                )}
                {artwork.year && (
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">연도</dt>
                    <dd>{artwork.year}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">판매 상태</dt>
                  <dd>{artwork.is_sold_out ? "Sold Out" : "구매 가능"}</dd>
                </div>
              </dl>

              {!artwork.is_sold_out && (
                <PurchaseInquiryForm
                  artworkTitle={artwork.title}
                  artworkArtist={artwork.artist}
                  artworkDimensions={artwork.dimensions}
                  artworkMedium={artwork.medium}
                />
              )}

              <div className="flex items-center justify-between border-t border-border/50 pt-5">
                <Button asChild variant="ghost" size="sm" className="gap-1">
                  <Link to="/gallery">
                    <ArrowLeft className="h-4 w-4" />
                    목록
                  </Link>
                </Button>
                <div className="flex gap-1">
                  <Button
                    asChild={!!prevId}
                    variant="ghost"
                    size="sm"
                    disabled={!prevId}
                    className="gap-1"
                  >
                    {prevId ? (
                      <Link to={`/gallery/${prevId}`}>
                        <ChevronLeft className="h-4 w-4" />
                        이전
                      </Link>
                    ) : (
                      <span>
                        <ChevronLeft className="h-4 w-4" />
                        이전
                      </span>
                    )}
                  </Button>
                  <Button
                    asChild={!!nextId}
                    variant="ghost"
                    size="sm"
                    disabled={!nextId}
                    className="gap-1"
                  >
                    {nextId ? (
                      <Link to={`/gallery/${nextId}`}>
                        다음
                        <ChevronRight className="h-4 w-4" />
                      </Link>
                    ) : (
                      <span>
                        다음
                        <ChevronRight className="h-4 w-4" />
                      </span>
                    )}
                  </Button>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Related */}
          {related && related.length > 0 && (
            <section className="mt-20 border-t border-border/50 pt-12">
              <h2 className="mb-6 font-serif text-xl font-light">관련 작품</h2>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {related.map((r) => (
                  <Link
                    key={r.id}
                    to={`/gallery/${r.id}`}
                    className="group block"
                  >
                    <div className="aspect-square overflow-hidden rounded-sm bg-warm/40">
                      <img
                        src={r.image_url}
                        alt={r.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <p className="mt-2 text-sm font-medium">{r.title}</p>
                    {r.medium && (
                      <p className="text-xs text-muted-foreground">{r.medium}</p>
                    )}
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
        <div className="py-16" />
      </main>
      <Footer />
    </div>
  );
};

export default ArtworkDetail;