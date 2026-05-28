import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Pencil, Trash2, Megaphone } from "lucide-react";

type Announcement = {
  id: string;
  message: string;
  link_url: string | null;
  is_active: boolean;
  sort_order: number;
  background_color: string;
  text_color: string;
  created_at: string;
};

const DEFAULT_FORM = {
  message: "",
  link_url: "",
  is_active: true,
  sort_order: 0,
  background_color: "hsl(var(--primary))",
  text_color: "hsl(var(--primary-foreground))",
};

const COLOR_PRESETS = [
  { label: "브랜드 (주황)", bg: "hsl(var(--primary))", fg: "hsl(var(--primary-foreground))" },
  { label: "다크", bg: "hsl(0 0% 9%)", fg: "hsl(0 0% 98%)" },
  { label: "베이지", bg: "hsl(33 60% 90%)", fg: "hsl(0 0% 15%)" },
  { label: "에메랄드", bg: "hsl(160 60% 30%)", fg: "hsl(0 0% 100%)" },
];

const AdminAnnouncements = () => {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [form, setForm] = useState(DEFAULT_FORM);

  const { data: items, isLoading } = useQuery({
    queryKey: ["admin-announcements"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("announcements")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Announcement[];
    },
  });

  const upsert = useMutation({
    mutationFn: async () => {
      if (!form.message.trim()) throw new Error("공지 메시지를 입력해주세요");
      const payload = {
        message: form.message.trim(),
        link_url: form.link_url.trim() || null,
        is_active: form.is_active,
        sort_order: Number(form.sort_order) || 0,
        background_color: form.background_color,
        text_color: form.text_color,
      };
      if (editing) {
        const { error } = await supabase
          .from("announcements")
          .update(payload)
          .eq("id", editing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("announcements").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-announcements"] });
      queryClient.invalidateQueries({ queryKey: ["public-announcements"] });
      toast({ title: editing ? "공지가 수정되었습니다" : "공지가 추가되었습니다" });
      setDialogOpen(false);
      setEditing(null);
      setForm(DEFAULT_FORM);
    },
    onError: (e: Error) =>
      toast({ title: "저장 실패", description: e.message, variant: "destructive" }),
  });

  const toggleActive = useMutation({
    mutationFn: async (item: Announcement) => {
      const { error } = await supabase
        .from("announcements")
        .update({ is_active: !item.is_active })
        .eq("id", item.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-announcements"] });
      queryClient.invalidateQueries({ queryKey: ["public-announcements"] });
    },
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("announcements").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-announcements"] });
      queryClient.invalidateQueries({ queryKey: ["public-announcements"] });
      toast({ title: "공지가 삭제되었습니다" });
    },
  });

  const openCreate = () => {
    setEditing(null);
    setForm(DEFAULT_FORM);
    setDialogOpen(true);
  };

  const openEdit = (item: Announcement) => {
    setEditing(item);
    setForm({
      message: item.message,
      link_url: item.link_url ?? "",
      is_active: item.is_active,
      sort_order: item.sort_order,
      background_color: item.background_color,
      text_color: item.text_color,
    });
    setDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-2xl">공지 배너 관리</h1>
          <p className="text-sm text-muted-foreground">
            메인 화면 상단에 가로로 흐르는 공지 배너를 관리합니다.
          </p>
        </div>
        <Dialog
          open={dialogOpen}
          onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) {
              setEditing(null);
              setForm(DEFAULT_FORM);
            }
          }}
        >
          <DialogTrigger asChild>
            <Button onClick={openCreate}>
              <Plus className="mr-2 h-4 w-4" /> 새 공지
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editing ? "공지 수정" : "공지 추가"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="message">메시지</Label>
                <Textarea
                  id="message"
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="예) 12월 도예 클래스 신청 접수 중입니다."
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="link">링크 URL (선택)</Label>
                <Input
                  id="link"
                  value={form.link_url}
                  onChange={(e) => setForm({ ...form, link_url: e.target.value })}
                  placeholder="/program 또는 https://..."
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="sort">정렬 순서</Label>
                  <Input
                    id="sort"
                    type="number"
                    value={form.sort_order}
                    onChange={(e) =>
                      setForm({ ...form, sort_order: Number(e.target.value) || 0 })
                    }
                  />
                </div>
                <div className="flex items-end gap-2">
                  <div className="flex items-center gap-2">
                    <Switch
                      id="active"
                      checked={form.is_active}
                      onCheckedChange={(c) => setForm({ ...form, is_active: c })}
                    />
                    <Label htmlFor="active">활성</Label>
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <Label>색상 프리셋</Label>
                <div className="flex flex-wrap gap-2">
                  {COLOR_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() =>
                        setForm({ ...form, background_color: p.bg, text_color: p.fg })
                      }
                      className="rounded-md border px-3 py-1.5 text-xs"
                      style={{ background: p.bg, color: p.fg }}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <Label className="mb-2 block text-xs text-muted-foreground">미리보기</Label>
                <div
                  className="overflow-hidden rounded-md border px-4 py-2 text-sm"
                  style={{ background: form.background_color, color: form.text_color }}
                >
                  {form.message || "공지 미리보기"}
                </div>
              </div>
              <Button
                className="w-full"
                onClick={() => upsert.mutate()}
                disabled={upsert.isPending}
              >
                {editing ? "수정 저장" : "공지 추가"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-3">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">불러오는 중...</p>
        ) : items?.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-12 text-muted-foreground">
            <Megaphone className="mb-2 h-8 w-8" />
            <p className="text-sm">등록된 공지가 없습니다.</p>
          </div>
        ) : (
          items?.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between rounded-lg border p-4"
            >
              <div className="flex flex-1 items-center gap-3">
                <span
                  className="rounded-md px-3 py-1 text-xs"
                  style={{
                    background: item.background_color,
                    color: item.text_color,
                  }}
                >
                  배너
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{item.message}</p>
                  {item.link_url && (
                    <p className="truncate text-xs text-muted-foreground">
                      → {item.link_url}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">
                  순서 {item.sort_order}
                </span>
                <Switch
                  checked={item.is_active}
                  onCheckedChange={() => toggleActive.mutate(item)}
                />
                <Button variant="ghost" size="icon" onClick={() => openEdit(item)}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    if (confirm("이 공지를 삭제하시겠습니까?")) remove.mutate(item.id);
                  }}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default AdminAnnouncements;