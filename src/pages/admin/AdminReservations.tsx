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
import { toast } from "@/hooks/use-toast";
import { Trash2 } from "lucide-react";
import { format } from "date-fns";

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

const AdminReservations = () => {
  const qc = useQueryClient();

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
              {loadingRes ? (
                <p className="p-6 text-center text-sm text-muted-foreground">로딩 중...</p>
              ) : reservations.length === 0 ? (
                <p className="p-6 text-center text-sm text-muted-foreground">접수된 예약이 없습니다</p>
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
                        <TableHead className="w-10" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {reservations.map((r) => (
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
    </div>
  );
};

export default AdminReservations;
