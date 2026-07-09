import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, Navigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { format, parseISO } from "date-fns";
import { ko } from "date-fns/locale";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { CalendarDays, Users, Loader2 } from "lucide-react";

const statusMeta: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  pending: { label: "대기", variant: "outline" },
  confirmed: { label: "확정", variant: "default" },
  completed: { label: "완료", variant: "secondary" },
  cancelled: { label: "취소", variant: "destructive" },
};

const MyReservations = () => {
  const { user, loading } = useAuth();
  const qc = useQueryClient();

  const { data: rows = [], isLoading } = useQuery({
    queryKey: ["my-reservations", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reservations")
        .select(
          "id, created_at, name, phone, email, participants, artwork_size, message, status, preferred_date, session_id, program_sessions(session_date, start_time, end_time, notes)",
        )
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const cancel = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("reservations")
        .update({ status: "cancelled" })
        .eq("id", id);
      if (error) throw error;
      // Best-effort cancellation email (to user + admin)
      try {
        await supabase.functions.invoke("send-reservation-email", {
          body: { id, type: "cancelled" },
        });
      } catch (e) {
        console.warn("cancellation email failed", e);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-reservations"] });
      qc.invalidateQueries({ queryKey: ["available-sessions"] });
      toast({ title: "예약이 취소되었습니다" });
    },
    onError: () => toast({ title: "취소 실패", variant: "destructive" }),
  });

  if (loading) return null;
  if (!user) return <Navigate to="/auth" replace />;

  return (
    <div className="min-h-screen bg-background">
      <Helmet>
        <title>내 예약 — H&O 연 스튜디오</title>
        <meta name="description" content="연 스튜디오에서 신청한 체험 예약 내역을 확인하고 관리합니다." />
      </Helmet>
      <Navbar />
      <main className="container mx-auto max-w-3xl px-4 py-16 md:px-8 md:py-24">
        <div className="mb-8">
          <h1 className="font-serif text-3xl font-semibold">내 예약</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            신청하신 체험 예약 내역입니다.
          </p>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : rows.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-4 p-12 text-center">
              <p className="text-muted-foreground">아직 예약 내역이 없습니다.</p>
              <Button asChild>
                <Link to="/program">프로그램 보러가기</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {rows.map((r) => {
              const s = r.program_sessions as
                | { session_date: string; start_time: string; end_time: string | null; notes: string | null }
                | null;
              const dateLabel = s
                ? `${format(parseISO(s.session_date), "yyyy년 M월 d일 (EEE)", { locale: ko })} · ${s.start_time.slice(0, 5)}${s.end_time ? ` – ${s.end_time.slice(0, 5)}` : ""}`
                : r.preferred_date || "일정 협의";
              const meta = statusMeta[r.status] ?? statusMeta.pending;
              const canCancel = r.status === "pending" || r.status === "confirmed";
              return (
                <Card key={r.id}>
                  <CardContent className="space-y-3 p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <CalendarDays className="h-4 w-4" />
                        {dateLabel}
                      </div>
                      <Badge variant={meta.variant}>{meta.label}</Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-sm">
                      <Badge variant="outline" className="gap-1">
                        <Users className="h-3 w-3" />
                        {r.participants}명
                      </Badge>
                      <Badge variant="outline">{r.artwork_size}</Badge>
                    </div>
                    {r.message && (
                      <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                        {r.message}
                      </p>
                    )}
                    <div className="flex items-center justify-between border-t border-border/60 pt-3 text-xs text-muted-foreground">
                      <span>
                        접수 {format(new Date(r.created_at), "yy.MM.dd HH:mm")}
                      </span>
                      {canCancel && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => cancel.mutate(r.id)}
                          disabled={cancel.isPending}
                          className="h-7 text-destructive hover:text-destructive"
                        >
                          예약 취소
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default MyReservations;