import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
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
import { format } from "date-fns";
import { RotateCcw } from "lucide-react";
import { SyntaxHighlightedJson } from "@/components/admin/edge-logs/SyntaxHighlightedJson";

type McpLog = {
  id: string;
  tool_name: string;
  input: unknown;
  output: unknown;
  is_error: boolean;
  error_message: string | null;
  duration_ms: number | null;
  created_at: string;
};

const TOOL_OPTIONS = [
  { value: "all", label: "전체" },
  { value: "list_posts", label: "list_posts" },
  { value: "list_artworks", label: "list_artworks" },
  { value: "list_announcements", label: "list_announcements" },
  { value: "get_studio_info", label: "get_studio_info" },
];

const OUTCOMES = [
  { value: "all", label: "전체" },
  { value: "success", label: "성공" },
  { value: "error", label: "오류" },
];

const AdminMcpLogs = () => {
  const [tool, setTool] = useState<string>("all");
  const [outcome, setOutcome] = useState<string>("all");
  const [selected, setSelected] = useState<McpLog | null>(null);

  const { data: logs = [], isLoading, refetch, isFetching } = useQuery({
    queryKey: ["admin-mcp-logs", tool, outcome],
    queryFn: async () => {
      let q = supabase
        // mcp_tool_logs isn't in generated types yet
        .from("mcp_tool_logs" as never)
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500);
      if (tool !== "all") q = q.eq("tool_name", tool);
      if (outcome === "success") q = q.eq("is_error", false);
      if (outcome === "error") q = q.eq("is_error", true);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as unknown as McpLog[];
    },
  });

  const lastResultByTool = useMemo(() => {
    const map = new Map<string, McpLog>();
    for (const log of logs) {
      if (!map.has(log.tool_name)) map.set(log.tool_name, log);
    }
    return map;
  }, [logs]);

  const handleReset = () => {
    setTool("all");
    setOutcome("all");
  };

  return (
    <div>
      <h1 className="font-serif text-2xl font-light">Agent 통합 (MCP) 이력</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        외부 에이전트가 호출한 MCP 툴의 실행 이력과 마지막 결과를 확인합니다
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {TOOL_OPTIONS.filter((t) => t.value !== "all").map((t) => {
          const last = lastResultByTool.get(t.value);
          return (
            <Card
              key={t.value}
              className={last ? "cursor-pointer transition hover:border-primary/50" : ""}
              onClick={() => last && setSelected(last)}
            >
              <CardContent className="space-y-2 p-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs">{t.label}</span>
                  {last ? (
                    <Badge variant={last.is_error ? "destructive" : "default"}>
                      {last.is_error ? "오류" : "성공"}
                    </Badge>
                  ) : (
                    <Badge variant="outline">기록 없음</Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {last
                    ? `마지막 실행: ${format(new Date(last.created_at), "yy.MM.dd HH:mm:ss")}`
                    : "아직 호출된 적이 없습니다"}
                </p>
                {last && (
                  <p className="text-[11px] text-muted-foreground">
                    소요 {last.duration_ms ?? "-"}ms
                  </p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="mt-6">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-muted-foreground">툴</span>
              <Select value={tool} onValueChange={setTool}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TOOL_OPTIONS.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-muted-foreground">결과</span>
              <Select value={outcome} onValueChange={setOutcome}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {OUTCOMES.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button variant="ghost" size="sm" onClick={handleReset} className="mb-0.5">
              <RotateCcw className="mr-1 h-4 w-4" />
              초기화
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isFetching}
              className="mb-0.5"
            >
              새로고침
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardContent className="p-0">
          {isLoading ? (
            <p className="p-6 text-center text-sm text-muted-foreground">로딩 중...</p>
          ) : logs.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">
              조건에 맞는 이력이 없습니다
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="whitespace-nowrap">실행 시각</TableHead>
                    <TableHead>툴</TableHead>
                    <TableHead>결과</TableHead>
                    <TableHead>소요</TableHead>
                    <TableHead>에러 메시지</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log) => (
                    <TableRow
                      key={log.id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => setSelected(log)}
                    >
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        {format(new Date(log.created_at), "yy.MM.dd HH:mm:ss")}
                      </TableCell>
                      <TableCell className="font-mono text-xs">{log.tool_name}</TableCell>
                      <TableCell>
                        <Badge variant={log.is_error ? "destructive" : "default"}>
                          {log.is_error ? "오류" : "성공"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs">
                        {log.duration_ms != null ? `${log.duration_ms}ms` : "-"}
                      </TableCell>
                      <TableCell className="max-w-[280px] truncate text-xs text-destructive">
                        {log.error_message ?? "-"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {!isLoading && logs.length > 0 && (
        <p className="mt-2 text-right text-xs text-muted-foreground">
          총 {logs.length}건 (최대 500건)
        </p>
      )}

      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>MCP 툴 실행 상세</DialogTitle>
            <DialogDescription>
              {selected && format(new Date(selected.created_at), "yyyy.MM.dd HH:mm:ss")}
            </DialogDescription>
          </DialogHeader>
          {selected && (
            <div className="space-y-4">
              <div className="grid grid-cols-[100px_1fr] gap-y-3 text-sm">
                <span className="text-muted-foreground">툴</span>
                <span className="font-mono">{selected.tool_name}</span>
                <span className="text-muted-foreground">결과</span>
                <Badge
                  variant={selected.is_error ? "destructive" : "default"}
                  className="w-fit"
                >
                  {selected.is_error ? "오류" : "성공"}
                </Badge>
                <span className="text-muted-foreground">소요</span>
                <span>{selected.duration_ms != null ? `${selected.duration_ms}ms` : "-"}</span>
                {selected.error_message && (
                  <>
                    <span className="text-muted-foreground">에러 메시지</span>
                    <span className="text-destructive">{selected.error_message}</span>
                  </>
                )}
              </div>

              <div className="border-t pt-4">
                <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  입력 (Input)
                </h4>
                <pre className="max-h-52 overflow-auto rounded-md bg-black/80 p-4 text-xs font-mono leading-relaxed">
                  <SyntaxHighlightedJson data={selected.input ?? {}} />
                </pre>
              </div>

              <div className="border-t pt-4">
                <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  결과 (Output)
                </h4>
                {selected.output ? (
                  <pre className="max-h-72 overflow-auto rounded-md bg-black/80 p-4 text-xs font-mono leading-relaxed">
                    <SyntaxHighlightedJson data={selected.output} />
                  </pre>
                ) : (
                  <p className="text-sm text-muted-foreground">-</p>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminMcpLogs;