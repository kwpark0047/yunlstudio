import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const StudioPreview = () => {
  const { data: section } = useQuery({
    queryKey: ["studio-content-preview"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("studio_content")
        .select("title, content, image_url")
        .eq("section_key", "philosophy")
        .single();
      if (error) throw error;
      return data;
    },
  });

  return (
    <section className="py-20 md:py-28">
      <div className="container mx-auto px-4 md:px-8">
        <div className="grid items-center gap-12 md:grid-cols-2">
          {/* Image */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="aspect-[4/5] overflow-hidden rounded-sm bg-warm/50"
          >
            {section?.image_url ? (
              <img
                src={section.image_url}
                alt={`${section.title || "연 스튜디오 작업 공간"} 사진`}
                className="h-full w-full object-cover"
                loading="lazy"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-warm-foreground/40">
                <span className="font-serif text-lg">Studio</span>
              </div>
            )}
          </motion.div>

          {/* Text */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, delay: 0.15 }}
          >
            <p className="text-xs font-medium uppercase tracking-[0.25em] text-muted-foreground">
              About the Studio
            </p>
            <h2 className="mt-4 font-serif text-3xl font-light leading-snug md:text-4xl">
              {section?.title || "공간에 담긴\n창작의 이야기"}
            </h2>
            <p className="mt-6 line-clamp-5 leading-relaxed text-muted-foreground">
              {section?.content ||
                "연 스튜디오는 전통과 현대가 어우러지는 공간입니다. 따뜻한 소재와 섬세한 손길로 만들어내는 작품들 속에서 일상의 아름다움을 발견합니다."}
            </p>
            <Link
              to="/studio"
              className="mt-8 inline-flex items-center gap-2 text-sm font-medium tracking-wide text-foreground transition-colors hover:text-accent-foreground"
            >
              자세히 보기
              <ArrowRight className="h-4 w-4" />
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default StudioPreview;
