import PotteryStudioIntro from "@/components/seo/PotteryStudioIntro";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Eye, MessageSquare, Plus, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { postSchema } from "@/lib/validations/board";
import { sanitizeText } from "@/lib/sanitize";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

const POSTS_PER_PAGE = 10;

const Board = () => {
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ title: "", content: "" });
  const [formErrors, setFormErrors] = useState<{ title?: string; content?: string }>({});
  const queryClient = useQueryClient();
  const { user, isEditor } = useAuth();

  // 관리자 승인을 받은 회원(editor 또는 admin)만 글쓰기 가능
  const canWrite = !!user && isEditor;
  const isPending = !!user && !isEditor;

  const { data: totalCount } = useQuery({
    queryKey: ["posts-count"],
    queryFn: async () => {
      const { count } = await supabase
        .from("posts")
        .select("*", { count: "exact", head: true });
      return count ?? 0;
    },
  });

  const { data: posts, isLoading } = useQuery({
    queryKey: ["posts", page],
    queryFn: async () => {
      const from = (page - 1) * POSTS_PER_PAGE;
      const to = from + POSTS_PER_PAGE - 1;
      const { data, error } = await supabase
        .from("posts")
        .select("*, comments:comments(count)")
        .order("is_notice", { ascending: false })
        .order("created_at", { ascending: false })
        .range(from, to);
      if (error) throw error;
      return data;
    },
  });

  const createPost = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("로그인이 필요합니다");
      const result = postSchema.safeParse(form);
      if (!result.success) {
        const errors = result.error.flatten().fieldErrors;
        setFormErrors({ title: errors.title?.[0], content: errors.content?.[0] });
        throw new Error("유효성 검사 실패");
      }
      setFormErrors({});
      const { error } = await supabase.from("posts").insert({
        title: result.data.title,
        content: result.data.content,
        author_id: user.id,
        author_name:
          user.user_metadata?.display_name ||
          (user.email ? user.email.split("@")[0] : "익명"),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      queryClient.invalidateQueries({ queryKey: ["posts-count"] });
      queryClient.invalidateQueries({ queryKey: ["recent-posts"] });
      setDialogOpen(false);
      setForm({ title: "", content: "" });
      setFormErrors({});
      toast({ title: "게시글이 작성되었습니다" });
    },
    onError: (err) => {
      if (err.message !== "유효성 검사 실패") {
        toast({ title: "게시글 작성에 실패했습니다. 권한을 확인해주세요.", variant: "destructive" });
      }
    },
  });

  const totalPages = Math.max(1, Math.ceil((totalCount ?? 0) / POSTS_PER_PAGE));

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
  };

  return (
    <div className="theme-transition flex min-h-screen flex-col">
      <Helmet>
        <title>도예 공방 소식·공지 — H&O 연 스튜디오</title>
        <meta name="description" content="서울 관악구 도예 공방 H&O 연 스튜디오의 도예 클래스 일정, 전시, 작품 소식과 공지사항을 확인하세요." />
        <link rel="canonical" href="https://yunlstudio.lovable.app/board" />
        <meta property="og:url" content="https://yunlstudio.lovable.app/board" />
        <meta property="og:title" content="게시판 — H&O 연 스튜디오" />
      </Helmet>
      <Navbar />
      <main className="theme-transition flex-1">
        <section data-section="board" className="theme-transition py-16 md:py-24">
          <div className="container mx-auto px-4 md:px-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              data-section="hero"
              className="flex flex-wrap items-end justify-between gap-4 rounded-md p-4"
            >
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.25em] text-muted-foreground">
                  Board
                </p>
                <h1 className="mt-3 font-serif text-3xl font-light md:text-4xl">
                  게시판
                </h1>
              </div>

              {/* 글쓰기 버튼 - 로그인한 사용자 */}
              {canWrite ? (
                <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) setForm({ title: "", content: "" }); }}>
                  <DialogTrigger asChild>
                    <Button size="sm" className="gap-1.5">
                      <Plus className="h-4 w-4" />
                      글쓰기
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                    <DialogHeader>
                      <DialogTitle>새 글 작성</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <label className="text-sm text-muted-foreground">제목 <span className="text-xs text-muted-foreground/60">(최대 200자)</span></label>
                        <Input
                          value={form.title}
                          onChange={(e) => { setForm({ ...form, title: e.target.value }); setFormErrors((p) => ({ ...p, title: undefined })); }}
                          placeholder="제목을 입력하세요"
                          maxLength={200}
                          className="mt-1"
                        />
                        {formErrors.title && <p className="mt-1 text-xs text-destructive">{formErrors.title}</p>}
                      </div>
                      <div>
                        <label className="text-sm text-muted-foreground">내용 <span className="text-xs text-muted-foreground/60">(최대 50,000자)</span></label>
                        <Textarea
                          value={form.content}
                          onChange={(e) => { setForm({ ...form, content: e.target.value }); setFormErrors((p) => ({ ...p, content: undefined })); }}
                          placeholder="내용을 입력하세요"
                          maxLength={50000}
                          className="mt-1 min-h-[200px]"
                        />
                        {formErrors.content && <p className="mt-1 text-xs text-destructive">{formErrors.content}</p>}
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" onClick={() => { setDialogOpen(false); setForm({ title: "", content: "" }); }}>
                          취소
                        </Button>
                        <Button
                          onClick={() => createPost.mutate()}
                          disabled={!form.title.trim() || !form.content.trim() || createPost.isPending}
                        >
                          <Send className="mr-1.5 h-3.5 w-3.5" />
                          게시
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              ) : isPending ? (
                <Button size="sm" variant="outline" disabled className="gap-1.5">
                  <Plus className="h-4 w-4" />
                  관리자 승인 대기 중
                </Button>
              ) : (
                <Link to="/auth">
                  <Button size="sm" variant="outline" className="gap-1.5">
                    <Plus className="h-4 w-4" />
                    로그인 후 글쓰기
                  </Button>
                </Link>
              )}
            </motion.div>

            {isPending && (
              <div className="mt-6 rounded-md border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-sm text-amber-700 dark:text-amber-400">
                회원가입이 완료되었습니다. 관리자의 승인 후 게시글과 댓글을 작성하실 수 있습니다.
              </div>
            )}

            <div className="mt-10">
              {isLoading ? (
                <div className="space-y-4">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="h-16 animate-pulse rounded-md bg-muted/30" />
                  ))}
                </div>
              ) : posts && posts.length > 0 ? (
                <div className="divide-y divide-border/60">
                  {posts.map((post, i) => (
                    <motion.div
                      key={post.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: i * 0.05 }}
                    >
                      <Link
                        to={`/board/${post.id}`}
                        className="group flex items-start justify-between gap-4 py-5 transition-colors hover:bg-card/50 -mx-4 px-4 rounded-md"
                      >
                        <div className="min-w-0 flex-1">
                         <h2 className="font-serif text-base font-medium transition-colors group-hover:text-primary md:text-lg truncate">
                            {post.is_notice && <span className="mr-2 inline-block rounded bg-primary px-1.5 py-0.5 align-middle font-sans text-[11px] text-primary-foreground">공지</span>}
                            {sanitizeText(post.title)}
                         </h2>
                          <div className="mt-1.5 flex items-center gap-3 text-xs text-muted-foreground">
                            <span>{post.author_name}</span>
                            <span>{formatDate(post.created_at)}</span>
                            <span className="flex items-center gap-1">
                              <Eye className="h-3 w-3" />
                              {post.views}
                            </span>
                            <span className="flex items-center gap-1">
                              <MessageSquare className="h-3 w-3" />
                              {(post.comments as Array<{ count: number }>)?.[0]?.count ?? 0}
                            </span>
                          </div>
                        </div>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="py-20 text-center text-muted-foreground">
                  <p className="font-serif text-lg">아직 게시글이 없습니다</p>
                </div>
              )}
            </div>

            {totalPages > 1 && (
              <div className="mt-10">
                <Pagination>
                  <PaginationContent>
                    {page > 1 && (
                      <PaginationItem>
                        <PaginationPrevious
                          href="#"
                          onClick={(e) => { e.preventDefault(); setPage(page - 1); }}
                        />
                      </PaginationItem>
                    )}
                    {Array.from({ length: totalPages }, (_, i) => i + 1)
                      .filter((p) => Math.abs(p - page) <= 2)
                      .map((p) => (
                        <PaginationItem key={p}>
                          <PaginationLink
                            href="#"
                            isActive={p === page}
                            onClick={(e) => { e.preventDefault(); setPage(p); }}
                          >
                            {p}
                          </PaginationLink>
                        </PaginationItem>
                      ))}
                    {page < totalPages && (
                      <PaginationItem>
                        <PaginationNext
                          href="#"
                          onClick={(e) => { e.preventDefault(); setPage(page + 1); }}
                        />
                      </PaginationItem>
                    )}
                  </PaginationContent>
                </Pagination>
              </div>
            )}
          </div>
        </section>
        <PotteryStudioIntro variant="board" />
      </main>
      <Footer />
    </div>
  );
};

export default Board;
