import { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { ArrowRight, Loader2 } from "lucide-react";

const reservationSchema = z.object({
  name: z.string().trim().min(1, "이름을 입력해주세요").max(50),
  phone: z
    .string()
    .trim()
    .min(1, "연락처를 입력해주세요")
    .max(20)
    .regex(/^[0-9-]+$/, "올바른 연락처를 입력해주세요"),
  email: z
    .string()
    .trim()
    .email("올바른 이메일을 입력해주세요")
    .max(255)
    .or(z.literal("")),
  preferred_date: z.string().max(100).optional(),
  artwork_size: z.string().min(1, "작품 크기를 선택해주세요"),
  message: z.string().trim().max(1000).optional(),
});

type ReservationValues = z.infer<typeof reservationSchema>;

const ReservationForm = () => {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<ReservationValues>({
    resolver: zodResolver(reservationSchema),
    defaultValues: {
      name: "",
      phone: "",
      email: "",
      preferred_date: "",
      artwork_size: "중형",
      message: "",
    },
  });

  const onSubmit = async (values: ReservationValues) => {
    setSubmitting(true);
    try {
      // Save to DB (client-generated id so the email function can reference it)
      const reservationId = crypto.randomUUID();
      const { error: dbError } = await supabase
        .from("reservations")
        .insert({
          id: reservationId,
          name: values.name,
          phone: values.phone,
          email: values.email || null,
          preferred_date: values.preferred_date || null,
          artwork_size: values.artwork_size,
          message: values.message || null,
        });

      if (dbError) throw dbError;

      // Send email notification to admin (function fetches the row by id)
      try {
        await supabase.functions.invoke("send-reservation-email", {
          body: { id: reservationId },
        });
      } catch {
        console.warn("Email notification failed, but reservation was saved.");
      }

      toast({
        title: "예약이 접수되었습니다 ✨",
        description: "빠른 시일 내에 연락드리겠습니다.",
      });
      form.reset();
      setOpen(false);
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
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg" className="gap-2">
          예약하기
          <ArrowRight className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl">
            테라코타 체험 예약
          </DialogTitle>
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
                  <FormLabel>이메일</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      placeholder="example@email.com"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="preferred_date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>희망 일시</FormLabel>
                  <FormControl>
                    <Input placeholder="예: 2026년 4월 첫째 주 토요일" {...field} />
                  </FormControl>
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
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="크기를 선택하세요" />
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

            <FormField
              control={form.control}
              name="message"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>요청사항</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="만들고 싶은 작품이나 궁금한 점을 적어주세요"
                      className="resize-none"
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  접수 중...
                </>
              ) : (
                "예약 신청하기"
              )}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default ReservationForm;
