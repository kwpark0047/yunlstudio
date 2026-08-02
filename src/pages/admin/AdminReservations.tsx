import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { Trash2, BellRing, Loader2, History, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { format } from "date-fns";
import { useState } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const statusLabels: Record<string, string> = {
  pending: "대기",
  confirmed: "확인",
  completed: "완료",
  cancelled: "취소",
};

const statusVariant = (s: string) => {
  if (s === "confirmed") return "default" as const;
  if (s === "completed") return "secondary" as const;
  if (s === "cancelled") return "destructive" as const;
  return "outline" as const;
};

const reminderMeta: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  sent: { label: "발송됨", variant: "default" },
  skipped_no_email: { label: "이메일 없음", variant: "secondary" },
  failed: { label: "실패", variant: "destructive" },
};

const AdminReservations = () => {
  const qc = useQueryClient();
  const [historyFor, setHistoryFor] = useState<{ id: string; name: string } | null>(null);
  const [reminderFilter, setReminderFilter] = useState<string>("all");
  const [search, setSearch] = useState("");

  const { data: reminderLogs = [], isLoading: loadingLogs } = useQuery({
    queryKey: ["reminder-logs", historyFor?.id],
    enabled: !!historyFor,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("reservation_reminder_logs")
        .select("*")
        .eq("reservation_id", historyFor!.id)
        .order("requested_at", { ascending: false });
      if (error) throw error;
      return data as Array<{
        id: string;
        requested_at: string;
        status: string;
        error: string | null;
        recipient_email: string | null;
        session_label: string | null;
        triggered_by: string;
      }>;
    },
  });

  const { data: reservations = [], isLoading: loadingRes } = useQuery({
    queryKey: ["admin-reservations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reservations")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: inquiries = [], isLoading: loadingInq } = useQuery({
    queryKey: ["admin-inquiries"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("inquiries")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const updateReservationStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase
        .from("reservations")
        .update({ status })
        .eq("id", id);
      if (error) throw error;
      if (status === "cancelled") {
        try {
          await supabase.functions.invoke("send-reservation-email", {
            body: { id, type: "cancelled" },
          });
        } catch (e) {
          console.warn("cancellation email failed", e);
        }
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-reservations"] });
      toast({ title: "상태가 변경되었습니다" });
    },
  });

  const updateInquiryStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase
        .from("inquiries")
        .update({ status })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-inquiries"] });
      toast({ title: "상태가 변경되었습니다" });
    },
  });

  const deleteReservation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("reservations").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-reservations"] });
      toast({ title: "예약이 삭제되었습니다" });
    },
  });

  const runReminders = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("send-reservation-reminders", {
        body: { triggered_by: "manual" },
      });
      if (error) throw error;
      return data as { checked?: number; sent?: number };
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["admin-reservations"] });
      qc.invalidateQueries({ queryKey: ["reminder-logs"] });
      toast({
        title: "리마인더 실행 완료",
        description: `검사 ${data?.checked ?? 0}건 · 발송 ${data?.sent ?? 0}건`,
      });
    },
    onError: () => toast({ title: "리마인더 실행 실패", variant: "destructive" }),
  });

  const deleteInquiry = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("inquiries").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-inquiries"] });
      toast({ title: "문의가 삭제되었습니다" });
    },
  });

  const filteredReservations = reservations.filter((r) => {
    const rr = r as typeof r & { reminder_sent_at: string | null; reminder_status: string | null };
    const key = !rr.reminder_sent_at ? "none" : rr.reminder_status ?? "sent";
    if (reminderFilter !== "all" && key !== reminderFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [r.name, r.phone, r.email, r.preferred_date, r.message]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q));
  });

  return (
    <div>
      <h1 className="font-serif text-2xl font-light">예약 & 문의 관리</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        접수된 예약과 체험 문의를 관리합니다
      </p>

      <Tabs defaultValue="reservations" className="mt-6">
        <TabsList>
          <TabsTrigger value="reservations">
            예약 ({reservations.length})
          </TabsTrigger>
          <TabsTrigger value="inquiries">
            문의 ({inquiries.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="reservations">
          <Card>
            <CardContent className="p-0">
              <div className="flex flex-wrap items-center gap-2 border-b border-border/60 px-4 py-2">
                <div className="relative min-w-[200px] flex-1">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="이름·연락처·이메일 검색"
                    aria-label="예약 검색"
                    className="h-8 pl-8 text-sm"
                  />
                </div>
                <Select value={reminderFilter} onValueChange={setReminderFilter}>
                  <SelectTrigger className="h-8 w-36" aria-label="리마인더 상태 필터">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">리마인더 전체</SelectItem>
                    <SelectItem value="none">미발송</SelectItem>
                    <SelectItem value="sent">발송됨</SelectItem>
                    <SelectItem value="skipped_no_email">이메일 없음</SelectItem>
                    <SelectItem value="failed">실패</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => runReminders.mutate()}
                  disabled={runReminders.isPending}
                >
                  {runReminders.isPending ? (
                    <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <BellRing className="mr-2 h-3.5 w-3.5" />
                  )}
                  리마인더 지금 실행
                </Button>
              </div>
              {loadingRes ? (
                <p className="p-6 text-center text-sm text-muted-foreground">로딩 중...</p>
              ) : filteredReservations.length === 0 ? (
                <p className="p-6 text-center text-sm text-muted-foreground">
                  {reservations.length === 0
                    ? "접수된 예약이 없습니다"
                    : "조건에 맞는 예약이 없습니다"}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>접수일</TableHead>
                        <TableHead>이름</TableHead>
                        <TableHead>연락처</TableHead>
                        <TableHead>이메일</TableHead>
                        <TableHead>희망일시</TableHead>
                        <TableHead>크기</TableHead>
                        <TableHead>요청사항</TableHead>
                        <TableHead>상태</TableHead>
                        <TableHead>리마인더</TableHead>
                        <TableHead className="w-20" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredReservations.map((r) => (
                        <TableRow key={r.id}>
                          <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                            {format(new Date(r.created_at), "yy.MM.dd HH:mm")}
                          </TableCell>
                          <TableCell className="font-medium">{r.name}</TableCell>
                          <TableCell className="text-sm">{r.phone}</TableCell>
                          <TableCell className="text-sm">{r.email || "-"}</TableCell>
                          <TableCell className="text-sm">{r.preferred_date || "-"}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{r.artwork_size}</Badge>
                          </TableCell>
                          <TableCell className="max-w-[200px] truncate text-sm">
                            {r.message || "-"}
                          </TableCell>
                          <TableCell>
                            <Select
                              value={r.status}
                              onValueChange={(v) =>
                                updateReservationStatus.mutate({ id: r.id, status: v })
                              }
                            >
                              <SelectTrigger className="h-8 w-24">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {Object.entries(statusLabels).map(([k, v]) => (
                                  <SelectItem key={k} value={k}>
                                    {v}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell>
                            {(() => {
                              const rr = r as typeof r & {
                                reminder_sent_at: string | null;
                                reminder_status: string | null;
                                reminder_error: string | null;
                              };
                              if (!rr.reminder_sent_at) {
                                return (
                                  <Badge variant="outline" className="text-muted-foreground">
                                    미발송
                                  </Badge>
                                );
                              }
                              const meta =
                                reminderMeta[rr.reminder_status ?? "sent"] ?? reminderMeta.sent;
                              const badge = (
                                <div className="flex flex-col gap-0.5">
                                  <Badge variant={meta.variant} className="w-fit">
                                    {meta.label}
                                  </Badge>
                                  <span className="whitespace-nowrap text-[10px] text-muted-foreground">
                                    {format(new Date(rr.reminder_sent_at), "yy.MM.dd HH:mm")}
                                  </span>
                                </div>
                              );
                              if (rr.reminder_error) {
                                return (
                                  <TooltipProvider>
                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <div>{badge}</div>
                                      </TooltipTrigger>
                                      <TooltipContent className="max-w-xs text-xs">
                                        {rr.reminder_error}
                                      </TooltipContent>
                                    </Tooltip>
                                  </TooltipProvider>
                                );
                              }
                              return badge;
                            })()}
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              aria-label="리마인더 이력 보기"
                              onClick={() => setHistoryFor({ id: r.id, name: r.name })}
                            >
                              <History className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive"
                              onClick={() => deleteReservation.mutate(r.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="inquiries">
          <Card>
            <CardContent className="p-0">
              {loadingInq ? (
                <p className="p-6 text-center text-sm text-muted-foreground">로딩 중...</p>
              ) : inquiries.length === 0 ? (
                <p className="p-6 text-center text-sm text-muted-foreground">접수된 문의가 없습니다</p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>접수일</TableHead>
                        <TableHead>이름</TableHead>
                        <TableHead>연락처</TableHead>
                        <TableHead>이메일</TableHead>
                        <TableHead>제목</TableHead>
                        <TableHead>내용</TableHead>
                        <TableHead>상태</TableHead>
                        <TableHead className="w-10" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {inquiries.map((inq) => (
                        <TableRow key={inq.id}>
                          <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                            {format(new Date(inq.created_at), "yy.MM.dd HH:mm")}
                          </TableCell>
                          <TableCell className="font-medium">{inq.name}</TableCell>
                          <TableCell className="text-sm">{inq.phone}</TableCell>
                          <TableCell className="text-sm">{inq.email || "-"}</TableCell>
                          <TableCell className="text-sm">{inq.subject}</TableCell>
                          <TableCell className="max-w-[250px] truncate text-sm">
                            {inq.message}
                          </TableCell>
                          <TableCell>
                            <Select
                              value={inq.status}
                              onValueChange={(v) =>
                                updateInquiryStatus.mutate({ id: inq.id, status: v })
                              }
                            >
                              <SelectTrigger className="h-8 w-24">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {Object.entries(statusLabels).map(([k, v]) => (
                                  <SelectItem key={k} value={k}>
                                    {v}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive"
                              onClick={() => deleteInquiry.mutate(inq.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={!!historyFor} onOpenChange={(o) => !o && setHistoryFor(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-serif font-light">리마인더 발송 이력</DialogTitle>
            <DialogDescription>
              {historyFor?.name}님 예약의 리마인더 요청 기록입니다.
            </DialogDescription>
          </DialogHeader>
          {loadingLogs ? (
            <p className="py-6 text-center text-sm text-muted-foreground">로딩 중...</p>
          ) : reminderLogs.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              아직 리마인더 발송 시도가 없습니다
            </p>
          ) : (
            <ol className="relative max-h-[60vh] space-y-4 overflow-y-auto border-l border-border pl-5">
              {reminderLogs.map((log) => {
                const meta = reminderMeta[log.status] ?? {
                  label: log.status,
                  variant: "outline" as const,
                };
                return (
                  <li key={log.id} className="relative">
                    <span className="absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full bg-primary" />
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs text-muted-foreground">
                        {format(new Date(log.requested_at), "yyyy.MM.dd HH:mm:ss")}
                      </span>
                      <Badge variant={meta.variant}>{meta.label}</Badge>
                      <Badge variant="outline" className="text-[10px]">
                        {log.triggered_by === "manual" ? "수동 실행" : "자동(예약)"}
                      </Badge>
                    </div>
                    <div className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                      {log.session_label && <p>세션: {log.session_label}</p>}
                      <p>수신: {log.recipient_email || "-"}</p>
                      {log.error && (
                        <p className="whitespace-pre-wrap break-all text-destructive">
                          에러: {log.error}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminReservations;
