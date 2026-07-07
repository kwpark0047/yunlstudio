import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format, parseISO } from "date-fns";
import { ko } from "date-fns/locale";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, CalendarDays, Users, ArrowRight, LogIn } from "lucide-react";
import { Link } from "react-router-dom";

type AvailableSession = {
  id: string;
  session_date: string;
  start_time: string;
  end_time: string | null;
  capacity: number;
  notes: string | null;
  booked: number;
  remaining: number;
};

const bookingSchema = z.object({
  name: z.string().trim().min(1, "이름을 입력해주세요").max(50),
  phone: z
    .string()
    .trim()
    .min(4, "연락처를 입력해주세요")
    .max(20)
    .regex(/^[0-9-]+$/, "올바른 연락처를 입력해주세요"),
  email: z.string().trim().email("올바른 이메일을 입력해주세요").max(255),
  participants: z.number().int().min(1).max(10),
  artwork_size: z.string().min(1),
  message: z.string().trim().max(1000).optional(),
});

type BookingValues = z.infer<typeof bookingSchema>;

const formatTime = (t: string) => t.slice(0, 5);

const SessionCard = ({
  session,
  onSelect,
  disabled,
}: {
  session: AvailableSession;
  onSelect: () => void;
  disabled?: boolean;
}) => {
  const soldOut = session.remaining <= 0;
  const dateLabel = format(parseISO(session.session_date), "M월 d일 (EEE)", {
    locale: ko,
  });
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border/60 bg-background p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1.5">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <CalendarDays className="h-4 w-4" />
          {dateLabel} · {formatTime(session.start_time)}
          {session.end_time ? ` – ${formatTime(session.end_time)}` : ""}
        </div>
        {session.notes && (
          <p className="text-sm text-muted-foreground">{session.notes}</p>
        )}
        <div className="flex items-center gap-2 pt-1">
          <Badge variant={soldOut ? "destructive" : "secondary"} className="gap-1">
            <Users className="h-3 w-3" />
            {soldOut
              ? "마감"
              : `잔여 ${session.remaining} / ${session.capacity}`}
          </Badge>
        </div>
      </div>
      <Button onClick={onSelect} disabled={disabled || soldOut} className="gap-1">
        {soldOut ? "마감" : "이 시간 예약"}
        {!soldOut && <ArrowRight className="h-4 w-4" />}
      </Button>
    </div>
  );
};

const SessionBooking = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [selected, setSelected] = useState<AvailableSession | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ["available-sessions"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_available_sessions", {
        from_date: new Date().toISOString().slice(0, 10),
      });
      if (error) throw error;
      return (data ?? []) as AvailableSession[];
    },
  });

  const form = useForm<BookingValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      name: "",
      phone: "",
      email: user?.email ?? "",
      participants: 1,
      artwork_size: "중형",
      message: "",
    },
  });

  const maxParticipants = useMemo(
    () => (selected ? Math.min(selected.remaining, 10) : 10),
    [selected],
  );

  const openBooking = (s: AvailableSession) => {
    form.reset({
      name: "",
      phone: "",
      email: user?.email ?? "",
      participants: 1,
      artwork_size: "중형",
      message: "",
    });
    setSelected(s);
  };

  const onSubmit = async (values: BookingValues) => {
    if (!selected || !user) return;
    if (values.participants > selected.remaining) {
      form.setError("participants", {
        message: `잔여 자리는 ${selected.remaining}명입니다`,
      });
      return;
    }
    setSubmitting(true);
    try {
      const reservationId = crypto.randomUUID();
      const { error } = await supabase.from("reservations").insert({
        id: reservationId,
        session_id: selected.id,
        user_id: user.id,
        name: values.name,
        phone: values.phone,
        email: values.email,
        participants: values.participants,
        artwork_size: values.artwork_size,
        preferred_date: `${selected.session_date} ${formatTime(selected.start_time)}`,
        message: values.message || null,
      });
      if (error) {
        if (error.message.includes("잔여 자리")) {
          toast({
            title: "예약 실패",
            description: "선택하신 세션의 잔여 자리가 부족합니다.",
            variant: "destructive",
          });
        } else {
          throw error;
        }
        return;
      }

      try {
        await supabase.functions.invoke("send-reservation-email", {
          body: { id: reservationId },
        });
      } catch {
        console.warn("이메일 발송 실패, 예약은 저장되었습니다.");
      }

      toast({
        title: "예약이 접수되었습니다 ✨",
        description: "확인 메일을 발송했습니다. 마이 예약에서 확인하세요.",
      });
      setSelected(null);
      qc.invalidateQueries({ queryKey: ["available-sessions"] });
      qc.invalidateQueries({ queryKey: ["my-reservations"] });
    } catch (err) {
      console.error(err);
      toast({
        title: "예약 접수 실패",
        description: "잠시 후 다시 시도해주세요.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-3xl space-y-4">
      {!user && (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border/60 bg-muted/40 p-6 text-center">
          <p className="text-sm text-muted-foreground">
            예약을 진행하려면 로그인이 필요합니다.
          </p>
          <Button asChild variant="outline" size="sm">
            <Link to="/auth">
              <LogIn className="mr-1 h-4 w-4" />
              로그인 / 회원가입
            </Link>
          </Button>
        </div>
      )}

      {isLoading ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          예약 가능한 세션을 불러오는 중...
        </p>
      ) : sessions.length === 0 ? (
        <p className="rounded-xl border border-border/60 bg-muted/30 p-6 text-center text-sm text-muted-foreground">
          현재 열려있는 세션이 없습니다. 아래 문의로 연락 주세요.
        </p>
      ) : (
        <div className="space-y-3">
          {sessions.map((s) => (
            <SessionCard
              key={s.id}
              session={s}
              onSelect={() => openBooking(s)}
              disabled={!user}
            />
          ))}
        </div>
      )}

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl">체험 예약</DialogTitle>
            {selected && (
              <DialogDescription>
                {format(parseISO(selected.session_date), "yyyy년 M월 d일 (EEE)", {
                  locale: ko,
                })}{" "}
                · {formatTime(selected.start_time)}
                {selected.end_time ? ` – ${formatTime(selected.end_time)}` : ""}
                {" "}· 잔여 {selected.remaining}자리
              </DialogDescription>
            )}
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>이름 *</FormLabel>
                    <FormControl>
                      <Input placeholder="홍길동" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>연락처 *</FormLabel>
                    <FormControl>
                      <Input placeholder="010-1234-5678" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>이메일 *</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="example@email.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name="participants"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>인원 *</FormLabel>
                      <Select
                        value={String(field.value)}
                        onValueChange={(v) => field.onChange(Number(v))}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {Array.from({ length: maxParticipants }, (_, i) => i + 1).map(
                            (n) => (
                              <SelectItem key={n} value={String(n)}>
                                {n}명
                              </SelectItem>
                            ),
                          )}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="artwork_size"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>작품 크기 *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="대형">대형</SelectItem>
                          <SelectItem value="중형">중형</SelectItem>
                          <SelectItem value="소형">소형</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="message"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>요청사항</FormLabel>
                    <FormControl>
                      <Textarea rows={3} className="resize-none" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> 접수 중...
                  </>
                ) : (
                  "예약 신청하기"
                )}
              </Button>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SessionBooking;