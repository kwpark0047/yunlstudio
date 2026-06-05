import { useState, useRef, useCallback } from "react";
import { useTheme, ThemeSettings, ThemeColors, HomepageLayout } from "@/hooks/useTheme";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { Save, Sun, Moon, Upload, Sparkles, GripVertical, Eye, X, Undo2, Check, ImagePlus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const FONT_OPTIONS = [
  "Noto Serif KR",
  "Noto Sans KR",
  "Libre Caslon Text",
  "Roboto",
  "Roboto Mono",
  "Georgia",
  "Arial",
];

const COLOR_FIELDS: { key: keyof ThemeColors; label: string }[] = [
  { key: "primary", label: "Primary (주 색상)" },
  { key: "secondary", label: "Secondary (보조)" },
  { key: "accent", label: "Accent (강조)" },
  { key: "background", label: "Background (배경)" },
  { key: "foreground", label: "Foreground (글자)" },
];

const TEXT_COLOR_FIELDS: { key: keyof ThemeColors; label: string; description: string }[] = [
  { key: "headingColor", label: "제목 텍스트", description: "H1~H6 제목에 적용" },
  { key: "bodyColor", label: "본문 텍스트", description: "일반 본문에 적용" },
  { key: "mutedColor", label: "보조 텍스트", description: "부가 설명, 날짜 등에 적용" },
  { key: "linkColor", label: "링크 텍스트", description: "하이퍼링크에 적용" },
];

const SECTION_LABELS: Record<string, string> = {
  hero: "히어로 섹션",
  gallery_preview: "갤러리 프리뷰",
  studio_preview: "스튜디오 프리뷰",
  recent_posts: "최근 게시글",
};

function hslToHex(hsl: string): string {
  const parts = hsl.split(" ").map((p) => parseFloat(p));
  if (parts.length < 3) return "#888888";
  const [h, s, l] = [parts[0], parts[1] / 100, parts[2] / 100];
  const a2 = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = l - a2 * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function hexToHsl(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b);
  let h = 0,
    s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
        break;
      case g:
        h = ((b - r) / d + 2) * 60;
        break;
      case b:
        h = ((r - g) / d + 4) * 60;
        break;
    }
  }
  return `${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

const AdminTheme = () => {
  const { theme, setTheme, saveTheme, layout, setLayout, saveLayout, isDark } = useTheme();
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [extractedPalette, setExtractedPalette] = useState<ThemeColors | null>(null);
  const [prevPalette, setPrevPalette] = useState<ThemeColors | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string>("");

  const MAX_SIZE_MB = 5;
  const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/jpg"];

  const updateColor = (key: keyof ThemeColors, hex: string) => {
    setTheme({
      ...theme,
      colors: { ...theme.colors, [key]: hexToHsl(hex) },
    });
  };

  const handleSaveTheme = async () => {
    setSaving(true);
    try {
      await saveTheme(theme);
      toast({ title: "테마가 저장되었습니다" });
    } catch {
      toast({ title: "저장 실패", variant: "destructive" });
    }
    setSaving(false);
  };

  const handleSaveLayout = async () => {
    setSaving(true);
    try {
      await saveLayout(layout);
      toast({ title: "레이아웃이 저장되었습니다" });
    } catch {
      toast({ title: "저장 실패", variant: "destructive" });
    }
    setSaving(false);
  };

  const moveSection = (index: number, direction: "up" | "down") => {
    const sections = [...layout.sections];
    const newIndex = direction === "up" ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= sections.length) return;
    [sections[index], sections[newIndex]] = [sections[newIndex], sections[index]];
    setLayout({ ...layout, sections });
  };

  const validateFile = (file: File): string | null => {
    if (!ALLOWED_TYPES.includes(file.type)) {
      return "JPG, PNG, WebP 형식만 업로드 가능합니다";
    }
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      return `파일 크기는 ${MAX_SIZE_MB}MB 이하여야 합니다`;
    }
    return null;
  };

  const processFile = useCallback(
    async (file: File) => {
      const err = validateFile(file);
      if (err) {
        toast({ title: "업로드 실패", description: err, variant: "destructive" });
        return;
      }

      // Local preview immediately
      const localUrl = URL.createObjectURL(file);
      setPreviewUrl(localUrl);
      setExtractedPalette(null);
      setAiLoading(true);
      setUploadProgress("이미지 업로드 중...");

      let filePath: string | null = null;
      try {
        const ext = file.name.split(".").pop() || "jpg";
        filePath = `theme-analysis/${Date.now()}-${crypto.randomUUID()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("images")
          .upload(filePath, file, { cacheControl: "3600", upsert: false });
        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage.from("images").getPublicUrl(filePath);

        setUploadProgress("AI가 색상을 분석 중입니다...");
        const { data, error } = await supabase.functions.invoke("analyze-theme", {
          body: { imageUrl: urlData.publicUrl },
        });
        if (error) throw error;

        if (data?.theme?.colors) {
          setExtractedPalette(data.theme.colors);
          toast({
            title: "팔레트 추출 완료",
            description: "아래에서 미리보고 적용하세요",
          });
        } else {
          throw new Error("팔레트 데이터를 받지 못했습니다");
        }
      } catch (e) {
        console.error(e);
        toast({ title: "이미지 분석에 실패했습니다", variant: "destructive" });
      } finally {
        // Cleanup uploaded storage file (we already have the palette)
        if (filePath) {
          supabase.storage.from("images").remove([filePath]).catch(() => {});
        }
        setAiLoading(false);
        setUploadProgress("");
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    },
    []
  );

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const applyExtractedPalette = () => {
    if (!extractedPalette) return;
    setPrevPalette(theme.colors);
    setTheme({ ...theme, colors: { ...theme.colors, ...extractedPalette } });
    setExtractedPalette(null);
    setPreviewUrl(null);
    toast({
      title: "팔레트가 적용되었습니다",
      description: "저장 버튼을 눌러 사이트에 반영하세요",
    });
  };

  const discardExtracted = () => {
    setExtractedPalette(null);
    setPreviewUrl(null);
  };

  const undoPalette = () => {
    if (!prevPalette) return;
    setTheme({ ...theme, colors: prevPalette });
    setPrevPalette(null);
    toast({ title: "이전 팔레트로 되돌렸습니다" });
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-2xl font-light">테마 및 시각 설정</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          사이트 전체의 색상, 폰트, 레이아웃을 관리합니다
        </p>
      </div>

      {/* AI Theme Generation */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Sparkles className="h-5 w-5 text-primary" />
            AI 테마 생성
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            이미지를 업로드하면 AI가 주요 색상을 추출해 팔레트를 제안합니다. JPG·PNG·WebP, 최대 {MAX_SIZE_MB}MB.
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={handleImageUpload}
          />

          <div className="grid gap-4 md:grid-cols-2">
            {/* Drop zone */}
            <div
              onClick={() => !aiLoading && fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                if (!aiLoading) setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              role="button"
              tabIndex={0}
              className={`group relative flex aspect-video cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-lg border-2 border-dashed transition-all ${
                isDragging
                  ? "border-primary bg-primary/5 scale-[1.01]"
                  : "border-border hover:border-primary/60 hover:bg-muted/40"
              } ${aiLoading ? "cursor-not-allowed opacity-70" : ""}`}
            >
              {previewUrl ? (
                <>
                  <img
                    src={previewUrl}
                    alt="업로드 미리보기"
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  {!aiLoading && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        discardExtracted();
                      }}
                      className="absolute right-2 top-2 rounded-full bg-background/90 p-1.5 shadow-sm hover:bg-background"
                      aria-label="이미지 제거"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {aiLoading && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background/70 backdrop-blur-sm">
                      <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                      <p className="text-xs font-medium text-foreground">{uploadProgress}</p>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="rounded-full bg-muted p-3 transition-colors group-hover:bg-primary/10">
                    <ImagePlus className="h-6 w-6 text-muted-foreground group-hover:text-primary" />
                  </div>
                  <p className="text-sm font-medium">
                    {isDragging ? "여기에 놓으세요" : "이미지를 드래그하거나 클릭"}
                  </p>
                  <p className="text-xs text-muted-foreground">JPG · PNG · WebP · {MAX_SIZE_MB}MB 이하</p>
                </>
              )}
            </div>

            {/* Extracted palette preview */}
            <div className="flex flex-col rounded-lg border border-border/60 bg-muted/20 p-4">
              <p className="mb-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                추출된 팔레트
              </p>
              {extractedPalette ? (
                <>
                  <div className="grid flex-1 grid-cols-5 gap-2">
                    {COLOR_FIELDS.map(({ key, label }) => {
                      const hsl = extractedPalette[key];
                      return (
                        <div key={key} className="flex flex-col items-center gap-1.5">
                          <div
                            className="h-12 w-full rounded-md ring-1 ring-border/40"
                            style={{ backgroundColor: hsl ? `hsl(${hsl})` : undefined }}
                            title={label}
                          />
                          <span className="text-[10px] text-muted-foreground text-center leading-tight">
                            {label.split(" ")[0]}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-4 flex gap-2">
                    <Button size="sm" onClick={applyExtractedPalette} className="flex-1 gap-1.5">
                      <Check className="h-3.5 w-3.5" /> 적용하기
                    </Button>
                    <Button size="sm" variant="outline" onClick={discardExtracted}>
                      취소
                    </Button>
                  </div>
                </>
              ) : (
                <div className="flex flex-1 items-center justify-center">
                  <p className="text-xs text-muted-foreground">
                    {aiLoading ? uploadProgress || "분석 중..." : "이미지를 업로드하면 여기에 표시됩니다"}
                  </p>
                </div>
              )}
            </div>
          </div>

          {prevPalette && (
            <div className="flex items-center justify-between rounded-md border border-border/60 bg-muted/30 px-3 py-2">
              <p className="text-xs text-muted-foreground">방금 적용한 팔레트를 되돌릴 수 있습니다</p>
              <Button size="sm" variant="ghost" onClick={undoPalette} className="gap-1.5">
                <Undo2 className="h-3.5 w-3.5" /> 되돌리기
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dark/Light Mode */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">다크/라이트 모드</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <Sun className="h-5 w-5 text-accent-foreground" />
            <Switch
              checked={isDark}
              onCheckedChange={() =>
                setTheme({ ...theme, mode: isDark ? "light" : "dark" })
              }
            />
            <Moon className="h-5 w-5 text-primary" />
            <span className="text-sm text-muted-foreground">
              현재: {isDark ? "다크 모드" : "라이트 모드"}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Color Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">색상 팔레트</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {COLOR_FIELDS.map(({ key, label }) => (
              <div key={key} className="space-y-2">
                <Label className="text-sm">{label}</Label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={hslToHex(theme.colors[key])}
                    onChange={(e) => updateColor(key, e.target.value)}
                    className="h-10 w-14 cursor-pointer rounded border border-border"
                  />
                  <Input
                    value={theme.colors[key]}
                    onChange={(e) =>
                      setTheme({
                        ...theme,
                        colors: { ...theme.colors, [key]: e.target.value },
                      })
                    }
                    placeholder="H S% L%"
                    className="font-mono text-xs"
                  />
                </div>
                {/* Preview swatch */}
                <div
                  className="h-6 w-full rounded"
                  style={{ backgroundColor: `hsl(${theme.colors[key]})` }}
                />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Text Color Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">텍스트 색상</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="mb-4 text-sm text-muted-foreground">
            각 텍스트 유형별 색상을 지정합니다. 비워두면 기본값이 적용됩니다.
          </p>
          <div className="grid gap-6 sm:grid-cols-2">
            {TEXT_COLOR_FIELDS.map(({ key, label, description }) => {
              const value = theme.colors[key] || "";
              return (
                <div key={key} className="space-y-2">
                  <Label className="text-sm font-medium">{label}</Label>
                  <p className="text-xs text-muted-foreground">{description}</p>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={value ? hslToHex(value) : "#000000"}
                      onChange={(e) => updateColor(key, e.target.value)}
                      className="h-10 w-14 cursor-pointer rounded border border-border"
                    />
                    <Input
                      value={value}
                      onChange={(e) =>
                        setTheme({
                          ...theme,
                          colors: { ...theme.colors, [key]: e.target.value },
                        })
                      }
                      placeholder="비워두면 기본값"
                      className="font-mono text-xs"
                    />
                    {value && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setTheme({
                            ...theme,
                            colors: { ...theme.colors, [key]: undefined as unknown as string },
                          })
                        }
                      >
                        초기화
                      </Button>
                    )}
                  </div>
                  {/* Preview */}
                  <p
                    className="mt-1 text-sm"
                    style={{ color: value ? `hsl(${value})` : undefined }}
                  >
                    미리보기 텍스트입니다
                  </p>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Font Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">타이포그래피</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>제목 폰트</Label>
              <Select
                value={theme.fonts.heading}
                onValueChange={(v) =>
                  setTheme({ ...theme, fonts: { ...theme.fonts, heading: v } })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FONT_OPTIONS.map((f) => (
                    <SelectItem key={f} value={f}>
                      <span style={{ fontFamily: `'${f}'` }}>{f}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p
                className="mt-2 text-lg"
                style={{ fontFamily: `'${theme.fonts.heading}', serif` }}
              >
                미리보기: 제목 텍스트
              </p>
            </div>
            <div className="space-y-2">
              <Label>본문 폰트</Label>
              <Select
                value={theme.fonts.body}
                onValueChange={(v) =>
                  setTheme({ ...theme, fonts: { ...theme.fonts, body: v } })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FONT_OPTIONS.map((f) => (
                    <SelectItem key={f} value={f}>
                      <span style={{ fontFamily: `'${f}'` }}>{f}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p
                className="mt-2 text-sm"
                style={{ fontFamily: `'${theme.fonts.body}', sans-serif` }}
              >
                미리보기: 본문 텍스트 샘플입니다. 이 텍스트는 선택한 폰트로 표시됩니다.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Homepage Layout */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">홈페이지 레이아웃</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="mb-4 text-sm text-muted-foreground">
            섹션 순서를 드래그하여 변경하세요
          </p>
          <div className="space-y-2">
            {layout.sections.map((section, i) => (
              <div
                key={section}
                className="flex items-center gap-3 rounded-lg border border-border/60 bg-card p-3"
              >
                <GripVertical className="h-4 w-4 text-muted-foreground" />
                <span className="flex-1 text-sm font-medium">
                  {SECTION_LABELS[section] || section}
                </span>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => moveSection(i, "up")}
                    disabled={i === 0}
                  >
                    ↑
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => moveSection(i, "down")}
                    disabled={i === layout.sections.length - 1}
                  >
                    ↓
                  </Button>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex justify-end">
            <Button size="sm" onClick={handleSaveLayout} disabled={saving}>
              <Save className="mr-1.5 h-3.5 w-3.5" />
              레이아웃 저장
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Save Theme */}
      <div className="flex items-center gap-4">
        <Button onClick={handleSaveTheme} disabled={saving} className="gap-2">
          <Save className="h-4 w-4" />
          테마 저장
        </Button>
        <a href="/" target="_blank" rel="noopener noreferrer">
          <Button variant="outline" className="gap-2">
            <Eye className="h-4 w-4" />
            사이트 미리보기
          </Button>
        </a>
      </div>
    </div>
  );
};

export default AdminTheme;
