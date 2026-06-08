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
import { ShoppingBag, Loader2 } from "lucide-react";

const purchaseSchema = z.object({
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
  message: z.string().trim().min(1, "문의 내용을 입력해주세요").max(2000),
});

type PurchaseValues = z.infer<typeof purchaseSchema>;

interface PurchaseInquiryFormProps {
  artworkTitle: string;
  artworkArtist?: string | null;
  artworkDimensions?: string | null;
  artworkMedium?: string | null;
}

const PurchaseInquiryForm = ({
  artworkTitle,
  artworkArtist,
  artworkDimensions,
  artworkMedium,
}: PurchaseInquiryFormProps) => {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<PurchaseValues>({
    resolver: zodResolver(purchaseSchema),
    defaultValues: {
      name: "",
      phone: "",
      email: "",
      message: "",
    },
  });

  const onSubmit = async (values: PurchaseValues) => {
    setSubmitting(true);
    try {
      const subject = `[구매문의] ${artworkTitle}`;
      const artworkInfo = [
        `작품명: ${artworkTitle}`,
        artworkArtist ? `작가: ${artworkArtist}` : null,
        artworkMedium ? `재료: ${artworkMedium}` : null,
        artworkDimensions ? `크기: ${artworkDimensions}` : null,
      ]
        .filter(Boolean)
        .join(" / ");

      const fullMessage = `${artworkInfo}\n\n${values.message}`;

      // Save to inquiries table (client-generated id so we can reference it
      // without needing SELECT privilege on the row)
      const inquiryId = crypto.randomUUID();
      const { error: dbError } = await supabase.from("inquiries").insert({
        id: inquiryId,
        name: values.name,
        phone: values.phone,
        email: values.email || null,
        subject,
        message: fullMessage,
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
        title: "구매 문의가 접수되었습니다 🎨",
        description: "빠른 시일 내에 연락드리겠습니다.",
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
        <Button size="sm" className="mt-4 w-full gap-2">
          <ShoppingBag className="h-4 w-4" />
          구매 문의
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl">구매 문의하기</DialogTitle>
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{artworkTitle}</span>
            {artworkArtist && ` · ${artworkArtist}`}
          </p>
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
              name="message"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>문의 내용 *</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="구매 관련 궁금한 점을 자유롭게 적어주세요"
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

export default PurchaseInquiryForm;
