import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { ko } from "date-fns/locale";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Trash2, Plus } from "lucide-react";

type SessionRow = {
  id: string;
  session_date: string;
  start_time: string;
  end_time: string | null;
  capacity: number;
  notes: string | null;
  is_active: boolean;
};

const AdminSessions = () => {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    session_date: "",
    start_time: "14:00",
    end_time: "16:00",
    capacity: 4,
    notes: "",
  });

  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ["admin-program-sessions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("program_sessions")
        .select("*")
        .order("session_date", { ascending: true })
        .order("start_time", { ascending: true });
      if (error) throw error;
      return data as SessionRow[];
    },
  });

  const { data: bookingsMap = {} } = useQuery({
    queryKey: ["admin-program-bookings-map"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reservations")
        .select("session_id, participants, status");
      if (error) throw error;
      const map: Record<string, number> = {};
      for (const r of data ?? []) {
        if (!r.session_id || r.status === "cancelled") continue;
        map[r.session_id] = (map[r.session_id] ?? 0) + (r.participants ?? 0);
      }
      return map;
    },
  });

  const createSession = useMutation({
    mutationFn: async () => {
      if (!form.session_date || !form.start_time) {
        throw new Error("날짜와 시작 시간을 입력해주세요");
      }
      const { error } = await supabase.from("program_sessions").insert({
        session_date: form.session_date,
        start_time: form.start_time,
        end_time: form.end_time || null,
        capacity: form.capacity,
        notes: form.notes || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-program-sessions"] });
      qc.invalidateQueries({ queryKey: ["available-sessions"] });
      setForm({ ...form, session_date: "", notes: "" });
      toast({ title: "세션이 추가되었습니다" });
    },
    onError: (e: Error) =>
      toast({ title: "추가 실패", description: e.message, variant: "destructive" }),
  });

  const toggleActive = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from("program_sessions")
        .update({ is_active })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-program-sessions"] });
      qc.invalidateQueries({ queryKey: ["available-sessions"] });
    },
  });

  const removeSession = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("program_sessions").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-program-sessions"] });
      qc.invalidateQueries({ queryKey: ["available-sessions"] });
      toast({ title: "세션이 삭제되었습니다" });
    },
    onError: (e: Error) =>
      toast({ title: "삭제 실패", description: e.message, variant: "destructive" }),
  });

  return (
    <div>
      <h1 className="font-serif text-2xl font-light">프로그램 세션 관리</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        예약 가능한 날짜/시간 슬롯을 관리합니다. 비활성화 시 프로그램 페이지에서 숨겨집니다.
      </p>

      <Card className="mt-6">
        <CardContent className="grid gap-3 p-6 sm:grid-cols-2 md:grid-cols-6">
          <div className="space-y-1.5">
            <Label htmlFor="session_date">날짜 *</Label>
            <Input
              id="session_date"
              type="date"
              value={form.session_date}
              onChange={(e) => setForm({ ...form, session_date: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="start_time">시작 *</Label>
            <Input
              id="start_time"
              type="time"
              value={form.start_time}
              onChange={(e) => setForm({ ...form, start_time: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="end_time">종료</Label>
            <Input
              id="end_time"
              type="time"
              value={form.end_time}
              onChange={(e) => setForm({ ...form, end_time: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="capacity">정원 *</Label>
            <Input
              id="capacity"
              type="number"
              min={1}
              max={50}
              value={form.capacity}
              onChange={(e) =>
                setForm({ ...form, capacity: Number(e.target.value) || 1 })
              }
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2 md:col-span-2">
            <Label htmlFor="notes">메모</Label>
            <Textarea
              id="notes"
              rows={1}
              placeholder="예: 소형 작품 전용"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2 md:col-span-6">
            <Button
              onClick={() => createSession.mutate()}
              disabled={createSession.isPending}
              className="gap-1"
            >
              <Plus className="h-4 w-4" />
              세션 추가
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardContent className="p-0">
          {isLoading ? (
            <p className="p-6 text-center text-sm text-muted-foreground">로딩 중...</p>
          ) : sessions.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">
              등록된 세션이 없습니다
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>날짜</TableHead>
                    <TableHead>시간</TableHead>
                    <TableHead>정원</TableHead>
                    <TableHead>예약</TableHead>
                    <TableHead>메모</TableHead>
                    <TableHead>공개</TableHead>
                    <TableHead className="w-10" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sessions.map((s) => {
                    const booked = bookingsMap[s.id] ?? 0;
                    const remaining = s.capacity - booked;
                    return (
                      <TableRow key={s.id}>
                        <TableCell className="whitespace-nowrap">
                          {format(parseISO(s.session_date), "yy.MM.dd (EEE)", { locale: ko })}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm">
                          {s.start_time.slice(0, 5)}
                          {s.end_time ? ` – ${s.end_time.slice(0, 5)}` : ""}
                        </TableCell>
                        <TableCell>{s.capacity}명</TableCell>
                        <TableCell>
                          <Badge variant={remaining <= 0 ? "destructive" : "secondary"}>
                            {booked}/{s.capacity} · 잔여 {remaining}
                          </Badge>
                        </TableCell>
                        <TableCell className="max-w-[240px] truncate text-sm text-muted-foreground">
                          {s.notes || "-"}
                        </TableCell>
                        <TableCell>
                          <Switch
                            checked={s.is_active}
                            onCheckedChange={(v) =>
                              toggleActive.mutate({ id: s.id, is_active: v })
                            }
                          />
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive"
                            onClick={() => {
                              if (booked > 0) {
                                toast({
                                  title: "삭제할 수 없습니다",
                                  description: "예약이 있는 세션은 삭제할 수 없습니다. 먼저 비활성화하세요.",
                                  variant: "destructive",
                                });
                                return;
                              }
                              removeSession.mutate(s.id);
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminSessions;