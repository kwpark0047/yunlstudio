import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { Helmet } from "react-helmet-async";

const Studio = () => {
  const { data: sections, isLoading } = useQuery({
    queryKey: ["studio-content"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("studio_content")
        .select("*")
        .order("sort_order");
      if (error) throw error;
      return data;
    },
  });

  const getSection = (key: string) => sections?.find((s) => s.section_key === key);

  const philosophy = getSection("philosophy");
  const artist = getSection("artist");
  const space = getSection("space");

  return (
    <div className="flex min-h-screen flex-col">
      <Helmet>
        <title>스튜디오 소개 — H&O 연 스튜디오</title>
        <meta name="description" content="H&O 연 스튜디오의 공예 철학, 대표 아티스트, 작업 공간을 소개합니다." />
        <link rel="canonical" href="https://yunlstudio.lovable.app/studio" />
        <meta property="og:url" content="https://yunlstudio.lovable.app/studio" />
        <meta property="og:title" content="스튜디오 소개 — H&O 연 스튜디오" />
      </Helmet>
      <Navbar />
      <main className="flex-1">
        {/* Hero */}
        <section className="relative flex items-center justify-center bg-warm/30 py-24 md:py-36">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="text-center"
          >
            <p className="text-xs font-medium uppercase tracking-[0.3em] text-muted-foreground">
              About
            </p>
            <h1 className="mt-4 font-serif text-4xl font-light leading-tight md:text-5xl">
              스튜디오 소개
            </h1>
          </motion.div>
        </section>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        ) : (
          <>
            {/* Philosophy */}
            {philosophy && (
              <section className="py-20 md:py-28">
                <div className="container mx-auto px-4 md:px-8">
                  <div className="mx-auto max-w-3xl text-center">
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.7 }}
                    >
                      <p className="text-xs font-medium uppercase tracking-[0.25em] text-muted-foreground">
                        Philosophy
                      </p>
                      <h2 className="mt-4 font-serif text-3xl font-light leading-snug md:text-4xl">
                        {philosophy.title}
                      </h2>
                      <p className="mt-8 text-lg leading-relaxed text-muted-foreground">
                        {philosophy.content}
                      </p>
                    </motion.div>
                  </div>
                </div>
              </section>
            )}

            {/* Artist */}
            {artist && (
              <section className="bg-secondary/20 py-20 md:py-28">
                <div className="container mx-auto px-4 md:px-8">
                  <div className="grid items-center gap-12 md:grid-cols-2">
                    <motion.div
                      initial={{ opacity: 0, x: -30 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.7 }}
                      className="aspect-[3/4] overflow-hidden rounded-sm bg-warm/50"
                    >
                       {artist.image_url ? (
                        <img
                          src={artist.image_url}
                          alt={`${artist.title || "대표 아티스트"} 프로필 사진`}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-warm-foreground/40">
                          <span className="font-serif text-lg">Artist</span>
                        </div>
                      )}
                    </motion.div>
                    <motion.div
                      initial={{ opacity: 0, x: 30 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.7, delay: 0.15 }}
                    >
                      <p className="text-xs font-medium uppercase tracking-[0.25em] text-muted-foreground">
                        Artist
                      </p>
                      <h2 className="mt-4 font-serif text-3xl font-light leading-snug md:text-4xl">
                        {artist.title}
                      </h2>
                      <p className="mt-6 leading-relaxed text-muted-foreground">
                        {artist.content}
                      </p>
                    </motion.div>
                  </div>
                </div>
              </section>
            )}

            {/* Space */}
            {space && (
              <section className="py-20 md:py-28">
                <div className="container mx-auto px-4 md:px-8">
                  <div className="grid items-center gap-12 md:grid-cols-2">
                    <motion.div
                      initial={{ opacity: 0, x: -30 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.7 }}
                      className="order-2 md:order-1"
                    >
                      <p className="text-xs font-medium uppercase tracking-[0.25em] text-muted-foreground">
                        Space
                      </p>
                      <h2 className="mt-4 font-serif text-3xl font-light leading-snug md:text-4xl">
                        {space.title}
                      </h2>
                      <p className="mt-6 leading-relaxed text-muted-foreground">
                        {space.content}
                      </p>
                    </motion.div>
                    <motion.div
                      initial={{ opacity: 0, x: 30 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.7, delay: 0.15 }}
                      className="order-1 aspect-[4/3] overflow-hidden rounded-sm bg-warm/50 md:order-2"
                    >
                       {space.image_url ? (
                        <img
                          src={space.image_url}
                          alt={`${space.title || "스튜디오 작업 공간"} 전경`}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-warm-foreground/40">
                          <span className="font-serif text-lg">Space</span>
                        </div>
                      )}
                    </motion.div>
                  </div>
                </div>
              </section>
            )}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default Studio;
