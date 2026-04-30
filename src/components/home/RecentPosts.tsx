import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const RecentPosts = () => {
  const { data: posts } = useQuery({
    queryKey: ["recent-posts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("posts")
        .select("id, title, content, created_at")
        .order("created_at", { ascending: false })
        .limit(3);
      if (error) throw error;
      return data;
    },
  });

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
  };

  const displayPosts = posts && posts.length > 0
    ? posts.map((p) => ({
        id: p.id,
        title: p.title,
        date: formatDate(p.created_at),
        excerpt: p.content.slice(0, 60) + (p.content.length > 60 ? "..." : ""),
      }))
    : [
        { id: "1", title: "아직 게시글이 없습니다", date: "", excerpt: "첫 번째 소식을 등록해보세요." },
      ];

  return (
    <section className="py-20 md:py-28">
      <div className="container mx-auto px-4 md:px-8">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.25em] text-muted-foreground">
              News
            </p>
            <h2 className="mt-3 font-serif text-3xl font-light md:text-4xl">
              소식
            </h2>
          </div>
          <Link
            to="/board"
            className="hidden items-center gap-2 text-sm font-medium tracking-wide text-foreground transition-colors hover:text-accent-foreground sm:inline-flex"
          >
            전체 보기
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 divide-y divide-border/60">
          {displayPosts.map((post, i) => (
            <motion.article
              key={post.id}
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
              className="group py-6 first:pt-0 last:pb-0"
            >
              <Link to={posts && posts.length > 0 ? `/board/${post.id}` : "/board"}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-serif text-base font-medium transition-colors group-hover:text-accent-foreground md:text-lg">
                      {post.title}
                    </h3>
                    <p className="mt-1 text-sm text-muted-foreground line-clamp-1">
                      {post.excerpt}
                    </p>
                  </div>
                  {post.date && (
                    <time className="shrink-0 text-xs text-muted-foreground">{post.date}</time>
                  )}
                </div>
              </Link>
            </motion.article>
          ))}
        </div>

        <Link
          to="/board"
          className="mt-8 inline-flex items-center gap-2 text-sm font-medium tracking-wide text-foreground sm:hidden"
        >
          전체 보기
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
};

export default RecentPosts;
