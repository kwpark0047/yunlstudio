import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Trash2, CheckCircle2, Clock, Shield, UserCheck, Users, Search, FileText } from "lucide-react";

type AppRole = "admin" | "editor" | "user";

interface RoleRow {
  id: string;
  user_id: string;
  role: AppRole;
  created_at: string;
}

interface ProfileRow {
  user_id: string;
  display_name: string | null;
  created_at: string;
}

interface PostCountRow {
  author_id: string;
}

const formatDate = (s: string) => {
  const d = new Date(s);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
};

const AdminRoles = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");

  const { data: roles, isLoading } = useQuery({
    queryKey: ["admin-user-roles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_roles")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as RoleRow[];
    },
  });

  const { data: profiles } = useQuery({
    queryKey: ["admin-profiles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("user_id, display_name, created_at");
      if (error) throw error;
      return data as ProfileRow[];
    },
  });

  const { data: postCounts } = useQuery({
    queryKey: ["admin-post-counts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("posts")
        .select("author_id");
      if (error) throw error;
      const map = new Map<string, number>();
      (data as PostCountRow[]).forEach((p) => {
        map.set(p.author_id, (map.get(p.author_id) ?? 0) + 1);
      });
      return map;
    },
  });

  const profileMap = useMemo(() => {
    const m = new Map<string, ProfileRow>();
    (profiles ?? []).forEach((p) => m.set(p.user_id, p));
    return m;
  }, [profiles]);

  const updateRole = useMutation({
    mutationFn: async ({ id, newRole }: { id: string; newRole: AppRole }) => {
      const { error } = await supabase.from("user_roles").update({ role: newRole }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-user-roles"] });
      toast({ title: "역할이 변경되었습니다" });
    },
    onError: () => toast({ title: "변경에 실패했습니다", variant: "destructive" }),
  });

  const bulkApprove = useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase
        .from("user_roles")
        .update({ role: "editor" as AppRole })
        .in("id", ids);
      if (error) throw error;
    },
    onSuccess: (_, ids) => {
      queryClient.invalidateQueries({ queryKey: ["admin-user-roles"] });
      toast({ title: `${ids.length}명을 일괄 승인했습니다` });
    },
    onError: () => toast({ title: "일괄 승인에 실패했습니다", variant: "destructive" }),
  });

  const deleteRole = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("user_roles").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-user-roles"] });
      toast({ title: "회원 권한이 삭제되었습니다" });
    },
  });

  const filtered = (roles ?? []).filter((r) => {
    if (!search.trim()) return true;
    const p = profileMap.get(r.user_id);
    const name = (p?.display_name ?? "").toLowerCase();
    return name.includes(search.toLowerCase()) || r.user_id.includes(search);
  });

  const pending = filtered.filter((r) => r.role === "user");
  const editors = filtered.filter((r) => r.role === "editor");
  const admins = filtered.filter((r) => r.role === "admin");

  const stats = {
    total: roles?.length ?? 0,
    pending: roles?.filter((r) => r.role === "user").length ?? 0,
    editors: roles?.filter((r) => r.role === "editor").length ?? 0,
    admins: roles?.filter((r) => r.role === "admin").length ?? 0,
  };

  const renderRow = (r: RoleRow) => {
    const profile = profileMap.get(r.user_id);
    const postCount = postCounts?.get(r.user_id) ?? 0;
    return (
      <div key={r.id} className="flex items-center justify-between gap-4 p-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium truncate">
              {profile?.display_name || "이름 없음"}
            </p>
            {r.role === "admin" && (
              <Badge variant="destructive" className="gap-1 text-[10px]">
                <Shield className="h-2.5 w-2.5" /> 관리자
              </Badge>
            )}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span className="font-mono">{r.user_id.slice(0, 8)}…</span>
            <span>가입 {profile ? formatDate(profile.created_at) : "—"}</span>
            <span className="flex items-center gap-1">
              <FileText className="h-3 w-3" /> 게시글 {postCount}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {r.role === "user" ? (
            <Button
              size="sm"
              onClick={() => updateRole.mutate({ id: r.id, newRole: "editor" })}
              disabled={updateRole.isPending}
              className="gap-1.5"
            >
              <UserCheck className="h-3.5 w-3.5" />
              승인
            </Button>
          ) : (
            <Select
              value={r.role}
              onValueChange={(v) => updateRole.mutate({ id: r.id, newRole: v as AppRole })}
            >
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">관리자</SelectItem>
                <SelectItem value="editor">승인됨</SelectItem>
                <SelectItem value="user">승인 대기로 되돌리기</SelectItem>
              </SelectContent>
            </Select>
          )}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 hover:text-destructive">
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>회원 권한을 삭제하시겠습니까?</AlertDialogTitle>
                <AlertDialogDescription>
                  이 작업은 회원의 역할 정보를 삭제합니다. 회원은 다시 가입하거나 역할이 재부여될 때까지 사이트 기능을 사용할 수 없게 됩니다.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>취소</AlertDialogCancel>
                <AlertDialogAction onClick={() => deleteRole.mutate(r.id)}>삭제</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    );
  };

  return (
    <div>
      <h1 className="font-serif text-2xl font-light">회원 승인 및 역할 관리</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        회원가입 후 관리자의 승인을 받아야 게시판에 글과 댓글을 작성할 수 있습니다.
      </p>

      {/* 통계 카드 */}
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="rounded-lg border border-border/60 bg-card/40 p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Users className="h-3.5 w-3.5" /> 전체 회원
          </div>
          <p className="mt-1 font-serif text-2xl">{stats.total}</p>
        </div>
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-4">
          <div className="flex items-center gap-2 text-xs text-amber-600 dark:text-amber-400">
            <Clock className="h-3.5 w-3.5" /> 승인 대기
          </div>
          <p className="mt-1 font-serif text-2xl">{stats.pending}</p>
        </div>
        <div className="rounded-lg border border-border/60 bg-card/40 p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <CheckCircle2 className="h-3.5 w-3.5" /> 승인된 회원
          </div>
          <p className="mt-1 font-serif text-2xl">{stats.editors}</p>
        </div>
        <div className="rounded-lg border border-border/60 bg-card/40 p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Shield className="h-3.5 w-3.5" /> 관리자
          </div>
          <p className="mt-1 font-serif text-2xl">{stats.admins}</p>
        </div>
      </div>

      {/* 검색 */}
      <div className="mt-6 relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="이름 또는 사용자 ID로 검색"
          className="pl-9"
        />
      </div>

      {isLoading ? (
        <div className="mt-8 flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      ) : (
        <>
          {/* 승인 대기 */}
          <section className="mt-8">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-amber-500" />
                <h2 className="text-sm font-semibold">승인 대기 ({pending.length})</h2>
              </div>
              {pending.length > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => bulkApprove.mutate(pending.map((p) => p.id))}
                  disabled={bulkApprove.isPending}
                  className="gap-1.5"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  전체 일괄 승인
                </Button>
              )}
            </div>
            {pending.length > 0 ? (
              <div className="divide-y divide-border/60 rounded-lg border border-amber-500/30 bg-amber-500/5">
                {pending.map(renderRow)}
              </div>
            ) : (
              <div className="rounded-lg border border-border/60 py-8 text-center text-sm text-muted-foreground">
                승인 대기 중인 회원이 없습니다
              </div>
            )}
          </section>

          {/* 승인된 회원 */}
          <section className="mt-10">
            <div className="mb-3 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-semibold">승인된 회원 ({editors.length})</h2>
            </div>
            {editors.length > 0 ? (
              <div className="divide-y divide-border/60 rounded-lg border border-border/60">
                {editors.map(renderRow)}
              </div>
            ) : (
              <div className="rounded-lg border border-border/60 py-8 text-center text-sm text-muted-foreground">
                승인된 회원이 없습니다
              </div>
            )}
          </section>

          {/* 관리자 */}
          <section className="mt-10">
            <div className="mb-3 flex items-center gap-2">
              <Shield className="h-4 w-4 text-destructive" />
              <h2 className="text-sm font-semibold">관리자 ({admins.length})</h2>
            </div>
            {admins.length > 0 ? (
              <div className="divide-y divide-border/60 rounded-lg border border-destructive/30 bg-destructive/5">
                {admins.map(renderRow)}
              </div>
            ) : (
              <div className="rounded-lg border border-border/60 py-8 text-center text-sm text-muted-foreground">
                관리자가 없습니다
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default AdminRoles;