import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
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
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import { CalendarIcon, RotateCcw, FileDown, Copy, Check } from "lucide-react";
import { cn } from "@/lib/utils";

/* ── JSON syntax-highlighter component ─────────────────────── */

const INDENT = "  ";

function SyntaxHighlightedJson({ data, level = 0 }: { data: unknown; level?: number }) {
  if (data === null) return <span className="text-purple-500">null</span>;
  if (typeof data === "boolean") return <span className="text-purple-500">{String(data)}</span>;
  if (typeof data === "number") return <span className="text-orange-500">{data}</span>;
  if (typeof data === "string")
    return <span className="text-emerald-500">"{data}"</span>;

  if (Array.isArray(data)) {
    if (data.length === 0) return <span>[]</span>;
    return (
      <span>
        <span className="text-muted-foreground">{"["}</span>
        {"\n"}
        {data.map((item, i) => (
          <span key={i}>
            {INDENT.repeat(level + 1)}
            <SyntaxHighlightedJson data={item} level={level + 1} />
            {i < data.length - 1 && <span className="text-muted-foreground">,</span>}
            {"\n"}
          </span>
        ))}
        {INDENT.repeat(level)}
        <span className="text-muted-foreground">{"]"}</span>
      </span>
    );
  }

  if (typeof data === "object") {
    const entries = Object.entries(data as Record<string, unknown>);
    if (entries.length === 0) return <span>{"{}"}</span>;
    return (
      <span>
        <span className="text-muted-foreground">{"{"}</span>
        {"\n"}
        {entries.map(([key, value], i) => (
          <span key={key}>
            {INDENT.repeat(level + 1)}
            <span className="text-blue-500">"{key}"</span>
            <span className="text-muted-foreground">: </span>
            <SyntaxHighlightedJson data={value} level={level + 1} />
            {i < entries.length - 1 && <span className="text-muted-foreground">,</span>}
            {"\n"}
          </span>
        ))}
        {INDENT.repeat(level)}
        <span className="text-muted-foreground">{"}"}</span>
      </span>
    );
  }

  return <span>{String(data)}</span>;
}


const ENDPOINTS = [
  { value: "all", label: "전체" },
  { value: "send-inquiry-email", label: "send-inquiry-email" },
  { value: "send-reservation-email", label: "send-reservation-email" },
];

const OUTCOMES = [
  { value: "all", label: "전체" },
  { value: "success", label: "성공" },
  { value: "bad_request", label: "잘못된 요청" },
  { value: "not_found", label: "데이터 없음" },
  { value: "config_error", label: "설정 오류" },
  { value: "upstream_error", label: "업스트림 오류" },
  { value: "internal_error", label: "내부 오류" },
];

const outcomeLabels: Record<string, string> = {
  success: "성공",
  bad_request: "잘못된 요청",
  not_found: "데이터 없음",
  config_error: "설정 오류",
  upstream_error: "업스트림 오류",
  internal_error: "내부 오류",
};

const outcomeVariant = (o: string) => {
  if (o === "success") return "default" as const;
  if (o === "bad_request" || o === "not_found") return "outline" as const;
  return "destructive" as const;
};

const CSV_COLUMNS = [
  { key: "created_at", label: "접수일" },
  { key: "endpoint", label: "엔드포인트" },
  { key: "outcome", label: "결과" },
  { key: "status_code", label: "상태 코드" },
  { key: "row_id", label: "Row ID" },
  { key: "ip", label: "IP" },
  { key: "user_agent", label: "User-Agent" },
  { key: "error_code", label: "에러 코드" },
] as const;

type CsvColumnKey = (typeof CSV_COLUMNS)[number]["key"];

type LogRow = {
  id: string;
  created_at: string;
  endpoint: string;
  outcome: string;
  status_code: number | null;
  row_id: string | null;
  ip: string | null;
  user_agent: string | null;
  error_code: string | null;
  request_body: unknown;
};

const DEFAULT_SELECTED: CsvColumnKey[] = [
  "created_at",
  "endpoint",
  "outcome",
  "status_code",
  "row_id",
  "ip",
  "user_agent",
  "error_code",
];

const AdminEdgeLogs = () => {
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);
  const [endpoint, setEndpoint] = useState<string>("all");
  const [outcome, setOutcome] = useState<string>("all");
  const [selectedColumns, setSelectedColumns] = useState<Set<CsvColumnKey>>(
    new Set(DEFAULT_SELECTED)
  );
  const [selectedLog, setSelectedLog] = useState<LogRow | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const copyField = async (field: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(
        () => setCopiedField((prev) => (prev === field ? null : prev)),
        2000,
      );
    } catch {
      // ignore clipboard errors (e.g. permissions)
    }
  };

  const CopyIconButton = ({ field, value }: { field: string; value: string }) => (
    <Button
      variant="ghost"
      size="sm"
      className="h-6 w-6 p-0"
      onClick={() => copyField(field, value)}
    >
      {copiedField === field ? (
        <Check className="h-3 w-3" />
      ) : (
        <Copy className="h-3 w-3" />
      )}
    </Button>
  );

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ["admin-edge-logs", startDate, endDate, endpoint, outcome],
    queryFn: async () => {
      let query = supabase
        .from("edge_request_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500);

      if (startDate) {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        query = query.gte("created_at", start.toISOString());
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query = query.lte("created_at", end.toISOString());
      }
      if (endpoint && endpoint !== "all") {
        query = query.eq("endpoint", endpoint);
      }
      if (outcome && outcome !== "all") {
        query = query.eq("outcome", outcome);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as LogRow[];
    },
  });

  const handleReset = () => {
    setStartDate(undefined);
    setEndDate(undefined);
    setEndpoint("all");
    setOutcome("all");
  };

  const toggleColumn = (key: CsvColumnKey) => {
    setSelectedColumns((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const handleExportCsv = () => {
    if (!logs.length || selectedColumns.size === 0) return;

    const activeColumns = CSV_COLUMNS.filter((c) => selectedColumns.has(c.key));
    const headers = activeColumns.map((c) => c.label);

    const rows = logs.map((log) =>
      activeColumns.map((col) => {
        switch (col.key) {
          case "created_at":
            return format(new Date(log.created_at), "yyyy-MM-dd HH:mm:ss");
          case "outcome":
            return outcomeLabels[log.outcome] || log.outcome;
          case "status_code":
            return log.status_code ?? "";
          case "row_id":
            return log.row_id ?? "";
          case "ip":
            return log.ip ?? "";
          case "user_agent":
            return (log.user_agent ?? "").replace(/"/g, '""');
          case "error_code":
            return log.error_code ?? "";
          default:
            return (log as Record<string, string | number | null>)[col.key] ?? "";
        }
      })
    );

    const csvContent = [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const fileName = `edge-logs_${format(new Date(), "yyyyMMdd_HHmmss")}.csv`;
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <h1 className="font-serif text-2xl font-light">Edge 함수 요청 로그</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        이메일 Edge 함수의 요청 기록을 확인합니다
      </p>

      <Card className="mt-6">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs">시작일</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-[160px] justify-start text-left font-normal",
                      !startDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {startDate ? format(startDate, "yyyy-MM-dd") : <span>날짜 선택</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={startDate}
                    onSelect={setStartDate}
                    initialFocus
                    locale={ko}
                    className="p-3 pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs">종료일</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-[160px] justify-start text-left font-normal",
                      !endDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {endDate ? format(endDate, "yyyy-MM-dd") : <span>날짜 선택</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={endDate}
                    onSelect={setEndDate}
                    initialFocus
                    locale={ko}
                    className="p-3 pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs">엔드포인트</Label>
              <Select value={endpoint} onValueChange={setEndpoint}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ENDPOINTS.map((e) => (
                    <SelectItem key={e.value} value={e.value}>
                      {e.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs">결과</Label>
              <Select value={outcome} onValueChange={setOutcome}>
                <SelectTrigger className="w-[160px]">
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

            <Button
              variant="ghost"
              size="sm"
              onClick={handleReset}
              className="mb-0.5"
            >
              <RotateCcw className="mr-1 h-4 w-4" />
              초기화
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              disabled={!logs.length || selectedColumns.size === 0}
              className="mb-0.5"
            >
              <FileDown className="mr-1 h-4 w-4" />
              CSV보내기
            </Button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-4">
            <span className="text-xs text-muted-foreground">보낼 컬럼:</span>
            {CSV_COLUMNS.map((col) => (
              <label
                key={col.key}
                className="flex cursor-pointer items-center gap-1.5 text-sm"
              >
                <Checkbox
                  checked={selectedColumns.has(col.key)}
                  onCheckedChange={() => toggleColumn(col.key)}
                />
                <span className="text-xs">{col.label}</span>
              </label>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardContent className="p-0">
          {isLoading ? (
            <p className="p-6 text-center text-sm text-muted-foreground">로딩 중...</p>
          ) : logs.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">
              조건에 맞는 로그가 없습니다
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="whitespace-nowrap">접수일</TableHead>
                    <TableHead>엔드포인트</TableHead>
                    <TableHead>결과</TableHead>
                    <TableHead className="whitespace-nowrap">상태 코드</TableHead>
                    <TableHead className="whitespace-nowrap">Row ID</TableHead>
                    <TableHead>IP</TableHead>
                    <TableHead>User-Agent</TableHead>
                    <TableHead>에러 코드</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log) => (
                    <TableRow
                      key={log.id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => setSelectedLog(log)}
                    >
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        {format(new Date(log.created_at), "yy.MM.dd HH:mm:ss")}
                      </TableCell>
                      <TableCell className="text-xs font-mono">{log.endpoint}</TableCell>
                      <TableCell>
                        <Badge variant={outcomeVariant(log.outcome)}>
                          {outcomeLabels[log.outcome] || log.outcome}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center text-xs">
                        {log.status_code ?? "-"}
                      </TableCell>
                      <TableCell className="max-w-[120px] truncate font-mono text-xs">
                        {log.row_id ?? "-"}
                      </TableCell>
                      <TableCell className="text-xs">{log.ip ?? "-"}</TableCell>
                      <TableCell className="max-w-[200px] truncate text-xs">
                        {log.user_agent ?? "-"}
                      </TableCell>
                      <TableCell className="text-xs text-destructive">
                        {log.error_code ?? "-"}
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

      <Dialog open={!!selectedLog} onOpenChange={(open) => !open && setSelectedLog(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>요청 상세</DialogTitle>
            <DialogDescription>
              {selectedLog && format(new Date(selectedLog.created_at), "yyyy.MM.dd HH:mm:ss")}
            </DialogDescription>
          </DialogHeader>
          {selectedLog && (
            <div className="space-y-4">
              <div className="grid grid-cols-[100px_1fr] gap-y-3 text-sm">
                <span className="text-muted-foreground">엔드포인트</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono">{selectedLog.endpoint}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(selectedLog.endpoint);
                        setCopiedField("endpoint");
                        setTimeout(() => setCopiedField((prev) => (prev === "endpoint" ? null : prev)), 2000);
                      } catch {
                        // ignore
                      }
                    }}
                  >
                    {copiedField === "endpoint" ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </Button>
                </div>

                <span className="text-muted-foreground">결과</span>
                <div className="flex items-center gap-2">
                  <Badge variant={outcomeVariant(selectedLog.outcome)}>
                    {outcomeLabels[selectedLog.outcome] || selectedLog.outcome}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(selectedLog.outcome);
                        setCopiedField("outcome");
                        setTimeout(() => setCopiedField((prev) => (prev === "outcome" ? null : prev)), 2000);
                      } catch {
                        // ignore
                      }
                    }}
                  >
                    {copiedField === "outcome" ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </Button>
                </div>

                <span className="text-muted-foreground">상태 코드</span>
                <div className="flex items-center gap-2">
                  <span>{selectedLog.status_code ?? "-"}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(String(selectedLog.status_code ?? "-"));
                        setCopiedField("status_code");
                        setTimeout(() => setCopiedField((prev) => (prev === "status_code" ? null : prev)), 2000);
                      } catch {
                        // ignore
                      }
                    }}
                  >
                    {copiedField === "status_code" ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </Button>
                </div>

                <span className="text-muted-foreground">에러 코드</span>
                <div className="flex items-center gap-2">
                  <span className="text-destructive">{selectedLog.error_code ?? "-"}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(selectedLog.error_code ?? "-");
                        setCopiedField("error_code");
                        setTimeout(() => setCopiedField((prev) => (prev === "error_code" ? null : prev)), 2000);
                      } catch {
                        // ignore
                      }
                    }}
                  >
                    {copiedField === "error_code" ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </Button>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  메타 정보
                </h4>
                <div className="grid grid-cols-[100px_1fr] gap-y-3 text-sm">
                  <span className="text-muted-foreground">ID</span>
                  <span className="font-mono text-xs">{selectedLog.id}</span>

                  <span className="text-muted-foreground">Row ID</span>
                  <span className="font-mono text-xs">{selectedLog.row_id ?? "-"}</span>

                  <span className="text-muted-foreground">IP</span>
                  <span className="font-mono text-xs">{selectedLog.ip ?? "-"}</span>

                  <span className="text-muted-foreground">User-Agent</span>
                  <span className="break-all text-xs">{selectedLog.user_agent ?? "-"}</span>
                </div>
              </div>

              <div className="border-t pt-4">
                <div className="mb-2 flex items-center justify-between">
                  <h4 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    요청 원문 (JSON)
                  </h4>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1 text-xs"
                    disabled={!selectedLog.request_body}
                    onClick={async () => {
                      try {
                        const text = JSON.stringify(selectedLog.request_body, null, 2);
                        await navigator.clipboard.writeText(text);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      } catch {
                        // ignore
                      }
                    }}
                  >
                    {copied ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copied ? "복사됨" : "복사"}
                  </Button>
                </div>
                {selectedLog.request_body ? (
                  <pre className="max-h-72 overflow-auto rounded-md bg-black/80 p-4 text-xs font-mono leading-relaxed">
                    <SyntaxHighlightedJson data={selectedLog.request_body} />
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

export default AdminEdgeLogs;