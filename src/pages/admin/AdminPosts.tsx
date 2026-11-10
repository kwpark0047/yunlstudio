import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { postSchema } from "@/lib/validations/board";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Pencil, Trash2 } from "lucide-react";

const AdminPosts = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<{ id: string; title: string; content: string; is_notice?: boolean } | null>(null);
  const [form, setForm] = useState({ title: "", content: "", is_notice: false });
  const [formErrors, setFormErrors] = useState<{ title?: string; content?: string }>({});

  const { data: posts, isLoading } = useQuery({
    queryKey: ["admin-posts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("posts")
        .select("*, comments:comments(count)")
        .order("is_notice", { ascending: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const upsertPost = useMutation({
    mutationFn: async () => {
      const result = postSchema.safeParse(form);
      if (!result.success) {
        const errors = result.error.flatten().fieldErrors;
        setFormErrors({ title: errors.title?.[0], content: errors.content?.[0] });
        throw new Error("유효성 검사 실패");
      }
      setFormErrors({});
      if (editingPost) {
        const { error } = await supabase
          .from("posts")
          .update({ title: result.data.title, content: result.data.content, is_notice: form.is_notice })
          .eq("id", editingPost.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("posts").insert({
          title: result.data.title,
          content: result.data.content,
          is_notice: form.is_notice,
          author_id: user!.id,
          author_name:
            user!.user_metadata?.display_name ||
            (user!.email ? user!.email.split("@")[0] : "관리자"),
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-posts"] });
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      queryClient.invalidateQueries({ queryKey: ["recent-posts"] });
      queryClient.invalidateQueries({ queryKey: ["public-announcements"] });
      setDialogOpen(false);
      resetForm();
      toast({ title: editingPost ? "수정되었습니다" : "게시글이 작성되었습니다" });
    },
    onError: (err) => {
      if (err.message !== "유효성 검사 실패") {
        toast({ title: "작업에 실패했습니다", variant: "destructive" });
      }
    },
  });

  const deletePost = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("posts").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-posts"] });
      queryClient.invalidateQueries({ queryKey: ["recent-posts"] });
      queryClient.invalidateQueries({ queryKey: ["public-announcements"] });
      toast({ title: "삭제되었습니다" });
    },
  });

  const resetForm = () => {
    setForm({ title: "", content: "", is_notice: false });
    setFormErrors({});
    setEditingPost(null);
  };

  const openEdit = (post: { id: string; title: string; content: string; is_notice?: boolean }) => {
    setEditingPost(post);
    setForm({ title: post.title, content: post.content, is_notice: !!post.is_notice });
    setDialogOpen(true);
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-2xl font-light">게시판 관리</h1>
          <p className="mt-1 text-sm text-muted-foreground">게시글을 작성하고 관리합니다</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              새 글 작성
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>{editingPost ? "게시글 수정" : "새 글 작성"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm text-muted-foreground">제목 <span className="text-xs text-muted-foreground/60">(최대 200자)</span></label>
                <Input
                  value={form.title}
                  onChange={(e) => { setForm({ ...form, title: e.target.value }); setFormErrors((p) => ({ ...p, title: undefined })); }}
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
                  maxLength={50000}
                  className="mt-1 min-h-[200px]"
                />
                {formErrors.content && <p className="mt-1 text-xs text-destructive">{formErrors.content}</p>}
              </div>
              <label className="flex items-center justify-between gap-4 rounded-md border border-border/60 p-3">
                <span>
                  <span className="block text-sm font-medium">공지로 게시</span>
                  <span className="block text-xs text-muted-foreground">게시판 맨 위에 고정되고, 사이트 상단 공지 배너에 제목이 표시됩니다</span>
                </span>
                <Switch checked={form.is_notice} onCheckedChange={(v) => setForm({ ...form, is_notice: v })} aria-label="공지로 게시" />
              </label>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => { setDialogOpen(false); resetForm(); }}>
                  취소
                </Button>
                <Button
                  onClick={() => upsertPost.mutate()}
                  disabled={!form.title.trim() || !form.content.trim() || upsertPost.isPending}
                >
                  {editingPost ? "수정" : "게시"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="mt-8">
        {isLoading ? (
          <div className="flex justify-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        ) : posts && posts.length > 0 ? (
          <div className="divide-y divide-border/60 rounded-lg border border-border/60">
            {posts.map((post) => (
              <div key={post.id} className="flex items-center justify-between gap-4 p-4">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-sm font-medium"><span className="truncate">{post.title}</span>{post.is_notice && <Badge className="shrink-0">공지</Badge>}</p>
                  <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                    <span>{post.author_name}</span>
                    <span>{formatDate(post.created_at)}</span>
                    <span>조회 {post.views}</span>
                    <span> {(post.comments as Array<{ count: number }>)?.[0]?.count ?? 0}</span>
                  </div>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(post)}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 hover:text-destructive"
                    onClick={() => deletePost.mutate(post.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-20 text-center text-muted-foreground">
            <p>아직 게시글이 없습니다</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPosts;
