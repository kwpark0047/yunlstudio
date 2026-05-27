import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useRef, useState, useEffect } from "react";

const GalleryPreview = () => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const { data: artworks } = useQuery({
    queryKey: ["gallery-artworks-preview"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("gallery_artworks")
        .select("id, title, image_url, artist, gallery_categories(name)")
        .order("created_at", { ascending: false })
        .limit(12);
      if (error) throw error;
      return data;
    },
  });

  const updateScrollState = () => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 0);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 2);
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    updateScrollState();
    el.addEventListener("scroll", updateScrollState);
    return () => el.removeEventListener("scroll", updateScrollState);
  }, [artworks]);

  const scroll = (dir: "left" | "right") => {
    const el = scrollRef.current;
    if (!el) return;
    const amount = el.clientWidth * 0.7;
    el.scrollBy({ left: dir === "left" ? -amount : amount, behavior: "smooth" });
  };

  const items = artworks && artworks.length > 0 ? artworks : null;

  return (
    <section className="bg-secondary/30 py-20 md:py-28">
      <div className="container mx-auto px-4 md:px-8">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.25em] text-muted-foreground">
              Gallery
            </p>
            <h2 className="mt-3 font-serif text-3xl font-light md:text-4xl">
              최근 작품
            </h2>
          </div>
          <div className="flex items-center gap-3">
            {items && items.length > 4 && (
              <div className="hidden gap-1 sm:flex">
                <button
                  onClick={() => scroll("left")}
                  disabled={!canScrollLeft}
                  aria-label="이전 작품으로 이동"
                  className="rounded-full border border-border p-1.5 transition-colors hover:bg-accent disabled:opacity-30"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={() => scroll("right")}
                  disabled={!canScrollRight}
                  aria-label="다음 작품으로 이동"
                  className="rounded-full border border-border p-1.5 transition-colors hover:bg-accent disabled:opacity-30"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
            <Link
              to="/gallery"
              className="hidden items-center gap-2 text-sm font-medium tracking-wide text-foreground transition-colors hover:text-accent-foreground sm:inline-flex"
            >
              전체 보기
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {items ? (
          <div
            ref={scrollRef}
            className="mt-10 flex gap-3 overflow-x-auto scroll-smooth pb-4 md:gap-5 scrollbar-hide"
            style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
          >
            {items.map((work, i) => (
              <motion.div
                key={work.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.08 }}
                className="group flex-shrink-0 cursor-pointer"
                style={{ width: "calc(50% - 6px)", minWidth: "160px", maxWidth: "280px" }}
              >
                <Link to="/gallery">
                  <div className="aspect-square overflow-hidden rounded-sm bg-warm/40 transition-all group-hover:shadow-md">
                    <img
                      src={work.image_url}
                      alt={work.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                  </div>
                  <p className="mt-3 truncate text-sm font-medium">{work.title}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {(work as { gallery_categories?: { name: string } }).gallery_categories?.name ?? work.artist ?? ""}
                  </p>
                </Link>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="aspect-square animate-pulse rounded-sm bg-warm/40" />
            ))}
          </div>
        )}

        <Link
          to="/gallery"
          className="mt-8 inline-flex items-center gap-2 text-sm font-medium tracking-wide text-foreground sm:hidden"
        >
          전체 보기
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
};

export default GalleryPreview;
