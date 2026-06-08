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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { MessageCircle, Loader2 } from "lucide-react";

const inquirySchema = z.object({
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
  subject: z
    .string()
    .trim()
    .min(1, "제목을 입력해주세요")
    .max(150, "제목은 150자 이내로 입력해주세요")
    .refine((v) => !/[\r\n]/.test(v), "제목에 줄바꿈을 사용할 수 없습니다"),
  message: z.string().trim().min(1, "문의 내용을 입력해주세요").max(2000),
});

type InquiryValues = z.infer<typeof inquirySchema>;

const InquiryForm = () => {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<InquiryValues>({
    resolver: zodResolver(inquirySchema),
    defaultValues: {
      name: "",
      phone: "",
      email: "",
      subject: "",
      message: "",
    },
  });

  const onSubmit = async (values: InquiryValues) => {
    setSubmitting(true);
    try {
      // Save to DB (client-generated id so the email function can reference it)
      const inquiryId = crypto.randomUUID();
      const { error: dbError } = await supabase
        .from("inquiries")
        .insert({
          id: inquiryId,
          name: values.name,
          phone: values.phone,
          email: values.email || null,
          subject: values.subject,
          message: values.message,
        });

      if (dbError) throw dbError;

      // Send email notification (function fetches the row by id)
      try {
        await supabase.functions.invoke("send-inquiry-email", {
          body: { id: inquiryId },
        });
      } catch {
        console.warn("Email notification failed, but inquiry was saved.");
      }

      toast({
        title: "문의가 접수되었습니다 ✉️",
        description: "빠른 시일 내에 답변드리겠습니다.",
      });
      form.reset();
      setOpen(false);
    } catch (err) {
      console.error(err);
      toast({
        title: "문의 접수 실패",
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
        <Button size="lg" variant="outline" className="gap-2">
          <MessageCircle className="h-4 w-4" />
          체험 문의
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl">체험 문의하기</DialogTitle>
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
                    <Input type="email" placeholder="example@email.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="subject"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>제목 *</FormLabel>
                  <FormControl>
                    <Input placeholder="문의 제목을 입력해주세요" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="message"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>문의 내용 *</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="궁금한 점을 자유롭게 적어주세요"
                      className="resize-none"
                      rows={4}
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
                  전송 중...
                </>
              ) : (
                "문의 보내기"
              )}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default InquiryForm;
