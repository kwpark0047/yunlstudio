import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowLeft, Trash2, Send, Pencil } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { postSchema, commentSchema } from "@/lib/validations/board";
import { sanitizeText } from "@/lib/sanitize";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";

const BoardDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, isAdmin, isEditor } = useAuth();
  const [comment, setComment] = useState("");
  const [commentError, setCommentError] = useState<string>();
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ title: "", content: "" });
  const [editErrors, setEditErrors] = useState<{ title?: string; content?: string }>({});

  const { data: post, isLoading } = useQuery({
    queryKey: ["post", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("posts")
        .select("*")
        .eq("id", id!)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  // Increment view count
  useEffect(() => {
    if (id) {
      supabase.rpc("increment_post_views", { post_id: id }).then(() => {});
    }
  }, [id]);

  const { data: comments } = useQuery({
    queryKey: ["comments", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("comments")
        .select("*")
        .eq("post_id", id!)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  const addComment = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("로그인이 필요합니다");
      const result = commentSchema.safeParse({ content: comment });
      if (!result.success) {
        setCommentError(result.error.flatten().fieldErrors.content?.[0]);
        throw new Error("유효성 검사 실패");
      }
      setCommentError(undefined);
      const { error } = await supabase.from("comments").insert({
        post_id: id!,
        author_id: user.id,
        author_name:
          user.user_metadata?.display_name ||
          (user.email ? user.email.split("@")[0] : "익명"),
        content: result.data.content,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setComment("");
      setCommentError(undefined);
      queryClient.invalidateQueries({ queryKey: ["comments", id] });
      toast({ title: "댓글이 등록되었습니다" });
    },
    onError: (err) => {
      if (err.message !== "유효성 검사 실패") {
        toast({ title: "댓글 등록에 실패했습니다", variant: "destructive" });
      }
    },
  });

  const deleteComment = useMutation({
    mutationFn: async (commentId: string) => {
      const { error } = await supabase.from("comments").delete().eq("id", commentId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["comments", id] });
      toast({ title: "댓글이 삭제되었습니다" });
    },
  });

  const deletePost = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("posts").delete().eq("id", id!);
      if (error) throw error;
    },
    onSuccess: () => {
      navigate("/board");
      toast({ title: "게시글이 삭제되었습니다" });
    },
  });

  const updatePost = useMutation({
    mutationFn: async () => {
      const result = postSchema.safeParse(editForm);
      if (!result.success) {
        const errors = result.error.flatten().fieldErrors;
        setEditErrors({ title: errors.title?.[0], content: errors.content?.[0] });
        throw new Error("유효성 검사 실패");
      }
      setEditErrors({});
      const { error } = await supabase
        .from("posts")
        .update({ title: result.data.title, content: result.data.content })
        .eq("id", id!);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["post", id] });
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      setEditing(false);
      setEditErrors({});
      toast({ title: "게시글이 수정되었습니다" });
    },
    onError: (err) => {
      if (err.message !== "유효성 검사 실패") {
        toast({ title: "수정에 실패했습니다", variant: "destructive" });
      }
    },
  });

  const isOwner = user?.id === post?.author_id;
  const canManage = isOwner || isAdmin;

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
  };

  const formatDateTime = (dateStr: string) => {
    const d = new Date(dateStr);
    return `${formatDate(dateStr)} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  };

  return (
    <div className="theme-transition flex min-h-screen flex-col">
      {post && (
        <Helmet>
          <title>{`${post.title} — H&O 연 스튜디오 게시판`}</title>
          <meta name="description" content={sanitizeText(post.content).slice(0, 155)} />
          <link rel="canonical" href={`https://yunlstudio.lovable.app/board/${post.id}`} />
          <meta property="og:type" content="article" />
          <meta property="og:title" content={post.title} />
          <meta property="og:url" content={`https://yunlstudio.lovable.app/board/${post.id}`} />
          <script type="application/ld+json">{JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: post.title,
            datePublished: post.created_at,
            author: { "@type": "Person", name: post.author_name },
          })}</script>
        </Helmet>
      )}
      <Navbar />
      <main className="theme-transition flex-1">
        <section data-section="board_detail" className="theme-transition py-16 md:py-24">
          <div className="container mx-auto max-w-3xl px-4 md:px-8">
            <Link
              to="/board"
              className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" />
              목록으로
            </Link>

            {isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-10 w-3/4" />
                <Skeleton className="h-4 w-1/4" />
                <Skeleton className="h-40 w-full" />
              </div>
            ) : post ? (
              <motion.article
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                  <div className="flex items-start justify-between gap-4">
                  <div>
                    <h1 className="font-serif text-2xl font-medium md:text-3xl">
                      {sanitizeText(post.title)}
                    </h1>
                    <div className="mt-3 flex items-center gap-3 text-sm text-muted-foreground">
                      <span>{post.author_name}</span>
                      <span>·</span>
                      <time>{formatDate(post.created_at)}</time>
                      <span>·</span>
                      <span>조회 {post.views}</span>
                    </div>
                  </div>
                  {canManage && !editing && (
                    <div className="flex gap-1">
                      {isOwner && (
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="게시글 수정"
                          onClick={() => {
                            setEditForm({ title: post.title, content: post.content });
                            setEditing(true);
                          }}
                          className="text-muted-foreground hover:text-primary"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="게시글 삭제"
                        onClick={() => {
                          if (window.confirm("정말 삭제하시겠습니까?")) deletePost.mutate();
                        }}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>

                {editing ? (
                  <div className="mt-8 space-y-4 border-t border-border/60 pt-8">
                    <div>
                      <label className="text-sm text-muted-foreground">제목 <span className="text-xs text-muted-foreground/60">(최대 200자)</span></label>
                      <Input
                        value={editForm.title}
                        onChange={(e) => { setEditForm({ ...editForm, title: e.target.value }); setEditErrors((p) => ({ ...p, title: undefined })); }}
                        maxLength={200}
                        className="mt-1"
                      />
                      {editErrors.title && <p className="mt-1 text-xs text-destructive">{editErrors.title}</p>}
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">내용 <span className="text-xs text-muted-foreground/60">(최대 50,000자)</span></label>
                      <Textarea
                        value={editForm.content}
                        onChange={(e) => { setEditForm({ ...editForm, content: e.target.value }); setEditErrors((p) => ({ ...p, content: undefined })); }}
                        maxLength={50000}
                        className="mt-1 min-h-[200px]"
                      />
                      {editErrors.content && <p className="mt-1 text-xs text-destructive">{editErrors.content}</p>}
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" onClick={() => { setEditing(false); setEditErrors({}); }}>취소</Button>
                      <Button
                        onClick={() => updatePost.mutate()}
                        disabled={!editForm.title.trim() || !editForm.content.trim() || updatePost.isPending}
                      >
                        수정 완료
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-8 border-t border-border/60 pt-8">
                    <div className="prose prose-neutral max-w-none whitespace-pre-wrap text-foreground">
                      {sanitizeText(post.content)}
                    </div>
                  </div>
                )}

                {/* Comments */}
                <div className="mt-12 border-t border-border/60 pt-8">
                  <h2 className="font-serif text-lg font-medium">
                    댓글 {comments?.length ?? 0}
                  </h2>

                  <div className="mt-6 space-y-4">
                    {comments?.map((c) => (
                      <div
                        key={c.id}
                        className="theme-transition rounded-lg bg-card/50 p-4"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-sm">
                            <span className="font-medium">{c.author_name}</span>
                            <span className="text-muted-foreground">
                              {formatDateTime(c.created_at)}
                            </span>
                          </div>
                          {(user?.id === c.author_id || isAdmin) && (
                            <button
                              onClick={() => deleteComment.mutate(c.id)}
                              className="text-xs text-muted-foreground transition-colors hover:text-destructive"
                            >
                              삭제
                            </button>
                          )}
                        </div>
                        <p className="mt-2 text-sm whitespace-pre-wrap">{sanitizeText(c.content)}</p>
                      </div>
                    ))}
                  </div>

                  {user && isEditor ? (
                    <div className="mt-6">
                      <Textarea
                        value={comment}
                        onChange={(e) => { setComment(e.target.value); setCommentError(undefined); }}
                        placeholder="댓글을 입력하세요... (최대 5,000자)"
                        maxLength={5000}
                        className="min-h-[80px] resize-none"
                      />
                      {commentError && <p className="mt-1 text-xs text-destructive">{commentError}</p>}
                      <div className="mt-3 flex justify-end">
                        <Button
                          size="sm"
                          onClick={() => addComment.mutate()}
                          disabled={!comment.trim() || addComment.isPending}
                        >
                          <Send className="mr-1.5 h-3.5 w-3.5" />
                          댓글 작성
                        </Button>
                      </div>
                    </div>
                  ) : user ? (
                    <p className="mt-6 rounded-md border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-center text-sm text-amber-700 dark:text-amber-400">
                      관리자의 승인 후 댓글을 작성하실 수 있습니다.
                    </p>
                  ) : (
                    <p className="mt-6 text-center text-sm text-muted-foreground">
                      댓글을 작성하려면{" "}
                      <Link to="/auth" className="text-primary underline">
                        로그인
                      </Link>
                      이 필요합니다.
                    </p>
                  )}
                </div>
              </motion.article>
            ) : (
              <div className="py-20 text-center text-muted-foreground">
                게시글을 찾을 수 없습니다.
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default BoardDetail;
