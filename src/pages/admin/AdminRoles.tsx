import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Trash2, CheckCircle2, Clock, Shield, UserCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const AdminRoles = () => {
  const queryClient = useQueryClient();

  const { data: users, isLoading } = useQuery({
    queryKey: ["admin-user-roles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_roles")
        .select("*, profiles(display_name)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const updateRole = useMutation({
    mutationFn: async ({ id, newRole }: { id: string; newRole: "admin" | "editor" | "user" }) => {
      const { error } = await supabase
        .from("user_roles")
        .update({ role: newRole })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-user-roles"] });
      toast({ title: "역할이 변경되었습니다" });
    },
    onError: () => {
      toast({ title: "변경에 실패했습니다", variant: "destructive" });
    },
  });

  const deleteRole = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("user_roles").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-user-roles"] });
      toast({ title: "역할이 삭제되었습니다" });
    },
  });

  const approveUser = (id: string) => {
    updateRole.mutate({ id, newRole: "editor" });
  };

  const roleBadgeVariant = (role: string) => {
    switch (role) {
      case "admin": return "destructive" as const;
      case "editor": return "default" as const;
      default: return "secondary" as const;
    }
  };

  const roleLabel = (role: string) => {
    switch (role) {
      case "admin": return "관리자";
      case "editor": return "승인됨";
      default: return "승인 대기";
    }
  };

  const roleIcon = (role: string) => {
    switch (role) {
      case "admin": return <Shield className="h-3.5 w-3.5" />;
      case "editor": return <CheckCircle2 className="h-3.5 w-3.5" />;
      default: return <Clock className="h-3.5 w-3.5" />;
    }
  };

  const pendingUsers = users?.filter((u) => u.role === "user") ?? [];
  const approvedUsers = users?.filter((u) => u.role !== "user") ?? [];

  return (
    <div>
      <h1 className="font-serif text-2xl font-light">회원 승인 및 역할 관리</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        회원가입 후 관리자 승인을 통해 게시판 작성 권한을 부여합니다
      </p>

      {isLoading ? (
        <div className="mt-8 flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      ) : (
        <>
          {/* 승인 대기 섹션 */}
          <div className="mt-8">
            <div className="mb-3 flex items-center gap-2">
              <Clock className="h-4 w-4 text-amber-500" />
              <h2 className="text-sm font-semibold">승인 대기 ({pendingUsers.length})</h2>
            </div>
            {pendingUsers.length > 0 ? (
              <div className="divide-y divide-border/60 rounded-lg border border-amber-500/30 bg-amber-500/5">
                {pendingUsers.map((u) => (
                  <div key={u.id} className="flex items-center justify-between gap-4 p-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">
                        {(u as { profiles?: { display_name: string } | null }).profiles?.display_name || "meyong-eopseum"}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">{u.user_id}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="gap-1">
                        <Clock className="h-3 w-3" />
                        승인 대기
                      </Badge>
                      <Button
                        size="sm"
                        onClick={() => approveUser(u.id)}
                        disabled={updateRole.isPending}
                        className="gap-1.5"
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        승인
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-border/60 py-8 text-center text-sm text-muted-foreground">
                승인 대기 중인 사용자가 없습니다
              </div>
            )}
          </div>

          {/* 승인된 사용자 섹션 */}
          <div className="mt-10">
            <div className="mb-3 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-semibold">승인된 회원 ({approvedUsers.length})</h2>
            </div>
            {approvedUsers.length > 0 ? (
              <div className="divide-y divide-border/60 rounded-lg border border-border/60">
                {approvedUsers.map((u) => (
                  <div key={u.id} className="flex items-center justify-between gap-4 p-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">
                        {(u as { profiles?: { display_name: string } | null }).profiles?.display_name || "meyong-eopseum"}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">{u.user_id}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Select
                        value={u.role}
                        onValueChange={(v) => updateRole.mutate({ id: u.id, newRole: v as "admin" | "editor" | "user" })}
                      >
                        <SelectTrigger className="w-28">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="admin">관리자</SelectItem>
                          <SelectItem value="editor">승인됨</SelectItem>
                          <SelectItem value="user">승인 대기</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 hover:text-destructive"
                        onClick={() => deleteRole.mutate(u.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-border/60 py-8 text-center text-sm text-muted-foreground">
                승인된 사용자가 없습니다
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default AdminRoles;
