import { useState, useRef, useCallback, useEffect } from "react";
import { useTheme, ThemeSettings, ThemeColors, HomepageLayout, ThemeMode, SectionColorMap } from "@/hooks/useTheme";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { toast } from "@/hooks/use-toast";
import { Save, Sun, Moon, Monitor, Upload, Sparkles, GripVertical, Eye, X, Undo2, Check, ImagePlus, Palette, Trash2, Bookmark } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import DesignLibrary from "@/components/admin/theme/DesignLibrary";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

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
  header: "헤더",
  hero: "히어로 섹션",
  gallery_preview: "갤러리 프리뷰",
  studio_preview: "스튜디오 프리뷰",
  recent_posts: "최근 게시글",
  footer: "푸터",
  board: "게시판 목록",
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
  const { user, isAdmin } = useAuth();
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [extractedPalette, setExtractedPalette] = useState<ThemeColors | null>(null);
  const [prevPalette, setPrevPalette] = useState<ThemeColors | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string>("");

  // Theme presets
  type Preset = {
    id: string;
    name: string;
    description: string | null;
    colors: ThemeColors;
    fonts: { heading: string; body: string };
    created_at: string;
  };
  const [presets, setPresets] = useState<Preset[]>([]);
  const [presetsLoading, setPresetsLoading] = useState(false);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [presetName, setPresetName] = useState("");
  const [presetDesc, setPresetDesc] = useState("");
  const [savingPreset, setSavingPreset] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Preset | null>(null);
  const [previewDark, setPreviewDark] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [paletteMode, setPaletteMode] = useState<"light" | "dark">("light");


  const loadPresets = useCallback(async () => {
    setPresetsLoading(true);
    const { data, error } = await supabase
      .from("theme_presets")
      .select("id,name,description,colors,fonts,created_at")
      .order("created_at", { ascending: false });
    if (!error && data) {
      setPresets(data as unknown as Preset[]);
    }
    setPresetsLoading(false);
  }, []);

  useEffect(() => {
    loadPresets();
  }, [loadPresets]);

  useEffect(() => {
    if (!autoPlay) return;
    const id = setInterval(() => {
      setPreviewDark((d) => !d);
    }, 2500);
    return () => clearInterval(id);
  }, [autoPlay]);

  const handleSavePreset = async () => {
    const name = presetName.trim();
    if (!name) {
      toast({ title: "이름을 입력하세요", variant: "destructive" });
      return;
    }
    setSavingPreset(true);
    try {
      const { error } = await supabase.from("theme_presets").insert([
        {
          name,
          description: presetDesc.trim() || null,
          colors: theme.colors as unknown as never,
          fonts: theme.fonts as unknown as never,
          created_by: user?.id ?? null,
        },
      ]);
      if (error) throw error;
      toast({ title: "프리셋이 저장되었습니다", description: name });
      setSaveDialogOpen(false);
      setPresetName("");
      setPresetDesc("");
      loadPresets();
    } catch (e) {
      console.error(e);
      toast({ title: "프리셋 저장 실패", variant: "destructive" });
    } finally {
      setSavingPreset(false);
    }
  };

  const applyPreset = (p: Preset) => {
    setPrevPalette(theme.colors);
    setTheme({
      ...theme,
      colors: { ...theme.colors, ...p.colors },
      fonts: { ...theme.fonts, ...p.fonts },
    });
    toast({
      title: `"${p.name}" 적용됨`,
      description: "저장 버튼을 눌러 사이트에 반영하세요",
    });
  };

  const handleDeletePreset = async () => {
    if (!deleteTarget) return;
    const { error } = await supabase.from("theme_presets").delete().eq("id", deleteTarget.id);
    if (error) {
      toast({ title: "삭제 실패", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "프리셋이 삭제되었습니다" });
      loadPresets();
    }
    setDeleteTarget(null);
  };

  const MAX_SIZE_MB = 5;
  const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/jpg"];

  const paletteColors: Partial<ThemeColors> =
    paletteMode === "dark" ? theme.darkColors ?? {} : theme.colors;

  const setPaletteValue = (key: keyof ThemeColors, value: string | undefined) => {
    if (paletteMode === "dark") {
      setTheme({
        ...theme,
        darkColors: { ...(theme.darkColors ?? {}), [key]: value },
      });
    } else {
      setTheme({ ...theme, colors: { ...theme.colors, [key]: value as string } });
    }
  };

  const updateColor = (key: keyof ThemeColors, hex: string) => {
    setPaletteValue(key, hexToHsl(hex));
  };


  const updateSectionColor = (
    section: string,
    mode: "light" | "dark",
    field: "background" | "foreground",
    value: string,
  ) => {
    const current: SectionColorMap = theme.sectionColors ?? {};
    const entry = current[section] ?? {};
    const modeColors = { ...(entry[mode] ?? {}), [field]: value || undefined };
    setTheme({
      ...theme,
      sectionColors: { ...current, [section]: { ...entry, [mode]: modeColors } },
    });
  };

  const resetSectionColors = (section: string) => {
    const current: SectionColorMap = { ...(theme.sectionColors ?? {}) };
    delete current[section];
    setTheme({ ...theme, sectionColors: current });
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

  /** Applies a design library combo and persists it immediately. */
  const handleApplyDesign = async (next: ThemeSettings) => {
    setTheme(next);
    setSaving(true);
    try {
      await saveTheme(next);
      toast({ title: "디자인이 적용되고 저장되었습니다" });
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

      {/* Design library */}
      <DesignLibrary theme={theme} onApply={handleApplyDesign} />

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

      {/* Theme Presets */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between text-lg">
            <span className="flex items-center gap-2">
              <Palette className="h-5 w-5 text-primary" />
              저장된 테마 프리셋
            </span>
            <Button size="sm" variant="outline" onClick={() => setSaveDialogOpen(true)} className="gap-1.5">
              <Bookmark className="h-3.5 w-3.5" /> 현재 테마 저장
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="mb-4 text-sm text-muted-foreground">
            현재 색상·폰트 조합을 이름과 함께 저장하고, 클릭 한 번으로 다시 불러올 수 있습니다.
          </p>

          {presetsLoading ? (
            <div className="flex justify-center py-8">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            </div>
          ) : presets.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border/60 bg-muted/20 py-10 text-center">
              <Palette className="mx-auto mb-2 h-8 w-8 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">아직 저장된 프리셋이 없습니다</p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {presets.map((p) => (
                <div
                  key={p.id}
                  className="group relative overflow-hidden rounded-lg border border-border/60 bg-card transition-all hover:border-primary/50 hover:shadow-md"
                >
                  {/* Swatch strip */}
                  <div className="flex h-12">
                    {(["primary", "secondary", "accent", "background", "foreground"] as const).map((k) => (
                      <div
                        key={k}
                        className="flex-1"
                        style={{ backgroundColor: p.colors?.[k] ? `hsl(${p.colors[k]})` : "transparent" }}
                      />
                    ))}
                  </div>

                  <div className="space-y-2 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{p.name}</p>
                        {p.description && (
                          <p className="truncate text-xs text-muted-foreground">{p.description}</p>
                        )}
                      </div>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(p)}
                          className="rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
                          aria-label="삭제"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                      <span style={{ fontFamily: `'${p.fonts?.heading}', serif` }}>
                        {p.fonts?.heading || "—"}
                      </span>
                      <span>/</span>
                      <span style={{ fontFamily: `'${p.fonts?.body}', sans-serif` }}>
                        {p.fonts?.body || "—"}
                      </span>
                    </div>
                    <Button size="sm" variant="secondary" className="w-full gap-1.5" onClick={() => applyPreset(p)}>
                      <Check className="h-3.5 w-3.5" /> 적용
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Save Preset Dialog */}
      <Dialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>현재 테마를 프리셋으로 저장</DialogTitle>
            <DialogDescription>
              지금 적용된 색상과 폰트가 함께 저장됩니다.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="preset-name">이름 *</Label>
              <Input
                id="preset-name"
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                placeholder="예: 가을 따뜻한 톤"
                maxLength={50}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="preset-desc">설명 (선택)</Label>
              <Textarea
                id="preset-desc"
                value={presetDesc}
                onChange={(e) => setPresetDesc(e.target.value)}
                placeholder="이 테마에 대한 메모"
                rows={2}
                maxLength={200}
              />
            </div>
            {/* Live swatch preview */}
            <div className="flex h-8 overflow-hidden rounded-md border border-border/60">
              {(["primary", "secondary", "accent", "background", "foreground"] as const).map((k) => (
                <div key={k} className="flex-1" style={{ backgroundColor: `hsl(${theme.colors[k]})` }} />
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSaveDialogOpen(false)} disabled={savingPreset}>
              취소
            </Button>
            <Button onClick={handleSavePreset} disabled={savingPreset}>
              {savingPreset ? "저장 중..." : "저장"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>프리셋 삭제</AlertDialogTitle>
            <AlertDialogDescription>
              "{deleteTarget?.name}" 프리셋을 삭제합니다. 이 작업은 되돌릴 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeletePreset} className="bg-destructive hover:bg-destructive/90">
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dark/Light/System Mode */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">다크/라이트 모드</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <Select
              value={theme.mode}
              onValueChange={(v) =>
                setTheme({ ...theme, mode: v as ThemeMode })
              }
              aria-label="사이트 테마 모드"
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="모드 선택" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="light">
                  <span className="flex items-center gap-2">
                    <Sun className="h-4 w-4" /> 라이트 모드
                  </span>
                </SelectItem>
                <SelectItem value="dark">
                  <span className="flex items-center gap-2">
                    <Moon className="h-4 w-4" /> 다크 모드
                  </span>
                </SelectItem>
                <SelectItem value="system">
                  <span className="flex items-center gap-2">
                    <Monitor className="h-4 w-4" /> 시스템 설정 자동
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
            <span className="text-sm text-muted-foreground">
              현재: {theme.mode === "system"
                ? `시스템 설정 자동 (${isDark ? "다크" : "라이트"})`
                : isDark
                  ? "다크 모드"
                  : "라이트 모드"}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Palette mode switch */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">팔레트 편집 모드</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={paletteMode === "light" ? "default" : "outline"}
              size="sm"
              onClick={() => setPaletteMode("light")}
            >
              <Sun className="mr-2 h-4 w-4" /> 라이트 색상
            </Button>
            <Button
              variant={paletteMode === "dark" ? "default" : "outline"}
              size="sm"
              onClick={() => setPaletteMode("dark")}
            >
              <Moon className="mr-2 h-4 w-4" /> 다크 색상
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            라이트와 다크 색상은 따로 저장되어, 다크 모드에서 라이트 색상이 덮어씌워지지 않습니다.
            {paletteMode === "dark" && " 다크 값을 비워두면 기본 다크 색상이 사용됩니다."}
          </p>
        </CardContent>
      </Card>

      {/* Color Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            색상 팔레트 · {paletteMode === "dark" ? "다크" : "라이트"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {COLOR_FIELDS.map(({ key, label }) => {
              const value = paletteColors[key] || "";
              return (
                <div key={key} className="space-y-2">
                  <Label className="text-sm">{label}</Label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={value ? hslToHex(value) : "#000000"}
                      onChange={(e) => updateColor(key, e.target.value)}
                      className="h-10 w-14 cursor-pointer rounded border border-border"
                    />
                    <Input
                      value={value}
                      onChange={(e) => setPaletteValue(key, e.target.value)}
                      placeholder={paletteMode === "dark" ? "비워두면 기본값" : "H S% L%"}
                      className="font-mono text-xs"
                    />
                    {paletteMode === "dark" && value && (
                      <Button variant="ghost" size="sm" onClick={() => setPaletteValue(key, undefined)}>
                        초기화
                      </Button>
                    )}
                  </div>
                  {/* Preview swatch */}
                  <div
                    className="h-6 w-full rounded border border-border"
                    style={{ backgroundColor: value ? `hsl(${value})` : "transparent" }}
                  />
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Text Color Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            텍스트 색상 · {paletteMode === "dark" ? "다크" : "라이트"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="mb-4 text-sm text-muted-foreground">
            각 텍스트 유형별 색상을 지정합니다. 비워두면 기본값이 적용됩니다.
          </p>
          <div className="grid gap-6 sm:grid-cols-2">
            {TEXT_COLOR_FIELDS.map(({ key, label, description }) => {
              const value = paletteColors[key] || "";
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
                      onChange={(e) => setPaletteValue(key, e.target.value)}
                      placeholder="비워두면 기본값"
                      className="font-mono text-xs"
                    />
                    {value && (
                      <Button variant="ghost" size="sm" onClick={() => setPaletteValue(key, undefined)}>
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

      {/* Section Colors */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">메인 섹션 색상</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-sm text-muted-foreground">
            메인 페이지 섹션별로 배경/글자 색상을 라이트·다크 모드 각각 지정합니다. 비워두면 기본 테마 색상이 사용되며, 테마 전환 시 자동으로 해당 모드의 색상으로 페이드됩니다.
          </p>
          {Object.keys(SECTION_LABELS).map((sectionKey) => (
            <div key={sectionKey} className="rounded-lg border border-border/60 p-4">
              <div className="mb-3 flex items-center justify-between">
                <Label className="text-sm font-medium">{SECTION_LABELS[sectionKey]}</Label>
                <Button variant="ghost" size="sm" onClick={() => resetSectionColors(sectionKey)}>
                  초기화
                </Button>
              </div>
              <div className="grid gap-6 sm:grid-cols-2">
                {(["light", "dark"] as const).map((mode) => (
                  <div key={mode} className="space-y-3">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      {mode === "light" ? "라이트 모드" : "다크 모드"}
                    </p>
                    {(["background", "foreground"] as const).map((field) => {
                      const value = theme.sectionColors?.[sectionKey]?.[mode]?.[field] || "";
                      return (
                        <div key={field} className="space-y-1.5">
                          <Label className="text-xs">
                            {field === "background" ? "배경 색상" : "글자 색상"}
                          </Label>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={value ? hslToHex(value) : mode === "dark" ? "#171717" : "#ffffff"}
                              onChange={(e) =>
                                updateSectionColor(sectionKey, mode, field, hexToHsl(e.target.value))
                              }
                              className="h-9 w-12 cursor-pointer rounded border border-border"
                            />
                            <Input
                              value={value}
                              onChange={(e) =>
                                updateSectionColor(sectionKey, mode, field, e.target.value)
                              }
                              placeholder="비워두면 기본값"
                              className="font-mono text-xs"
                            />
                          </div>
                        </div>
                      );
                    })}
                    <div
                      className="flex h-14 items-center justify-center rounded border border-border/60 text-xs"
                      style={{
                        backgroundColor: theme.sectionColors?.[sectionKey]?.[mode]?.background
                          ? `hsl(${theme.sectionColors[sectionKey][mode]!.background})`
                          : undefined,
                        color: theme.sectionColors?.[sectionKey]?.[mode]?.foreground
                          ? `hsl(${theme.sectionColors[sectionKey][mode]!.foreground})`
                          : undefined,
                      }}
                    >
                      미리보기 텍스트
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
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
          <CardTitle className="text-lg">테마 전환 애니메이션</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <Label>라이트/다크 페이드 지속 시간</Label>
            <span className="text-sm font-medium text-muted-foreground">
              {theme.transitionDuration ?? 500}ms
            </span>
          </div>
          <Slider
            value={[theme.transitionDuration ?? 500]}
            min={0}
            max={2000}
            step={50}
            onValueChange={([v]) => setTheme({ ...theme, transitionDuration: v })}
          />
          <p className="text-xs text-muted-foreground">
            0ms는 즉시 전환, 값이 클수록 배경과 색상이 천천히 페이드됩니다.
          </p>

          {/* Real-time fade transition preview */}
          <div className="mt-6 rounded-lg border border-border/60 bg-muted/20 p-4">
            <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <Label className="text-sm font-medium">실시간 전환 미리보기</Label>
                <p className="text-xs text-muted-foreground">
                  설정한 지속 시간으로 라이트↔다크 전환을 확인하세요
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <Switch
                    id="preview-autoplay"
                    checked={autoPlay}
                    onCheckedChange={setAutoPlay}
                  />
                  <Label htmlFor="preview-autoplay" className="text-xs">
                    자동 재생
                  </Label>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setPreviewDark((d) => !d)}
                >
                  {previewDark ? "라이트로 전환" : "다크로 전환"}
                </Button>
              </div>
            </div>

            <div
              className={`relative h-48 overflow-hidden rounded-xl ${previewDark ? "dark" : ""}`}
              style={{
                transitionDuration: `${theme.transitionDuration ?? 500}ms`,
                transitionProperty: "background-color, color, border-color",
              }}
            >
              {/* Light gradient layer */}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "radial-gradient(600px 400px at 20% 30%, hsl(15 65% 78% / 0.35), transparent 60%), radial-gradient(500px 350px at 80% 20%, hsl(35 70% 80% / 0.3), transparent 62%), radial-gradient(550px 450px at 70% 80%, hsl(340 45% 82% / 0.28), transparent 65%)",
                  opacity: previewDark ? 0 : 1,
                  transition: `opacity ${theme.transitionDuration ?? 500}ms ease-in-out`,
                }}
              />
              {/* Dark gradient layer */}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "radial-gradient(600px 400px at 20% 30%, hsl(15 45% 42% / 0.35), transparent 60%), radial-gradient(500px 350px at 80% 20%, hsl(35 45% 40% / 0.3), transparent 62%), radial-gradient(550px 450px at 70% 80%, hsl(340 30% 40% / 0.28), transparent 65%)",
                  opacity: previewDark ? 1 : 0,
                  transition: `opacity ${theme.transitionDuration ?? 500}ms ease-in-out`,
                }}
              />
              {/* Light dot texture */}
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage:
                    "radial-gradient(hsl(25 50% 75% / 0.35) 1px, transparent 1px), radial-gradient(hsl(10 55% 84% / 0.3) 1px, transparent 1px)",
                  backgroundSize: "48px 48px, 72px 72px",
                  backgroundPosition: "0 0, 24px 36px",
                  opacity: previewDark ? 0 : 0.35,
                  transition: `opacity ${theme.transitionDuration ?? 500}ms ease-in-out`,
                }}
              />
              {/* Dark dot texture */}
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage:
                    "radial-gradient(hsl(25 40% 70% / 0.22) 1px, transparent 1px), radial-gradient(hsl(10 35% 78% / 0.18) 1px, transparent 1px)",
                  backgroundSize: "48px 48px, 72px 72px",
                  backgroundPosition: "0 0, 24px 36px",
                  opacity: previewDark ? 0.4 : 0,
                  transition: `opacity ${theme.transitionDuration ?? 500}ms ease-in-out`,
                }}
              />

              {/* Sample content */}
              <div className="relative z-10 flex h-full items-center justify-center">
                <div
                  className="theme-transition max-w-xs rounded-lg border border-border/60 bg-card/85 p-5 shadow-lg backdrop-blur-sm"
                  style={{ transitionDuration: `${theme.transitionDuration ?? 500}ms` }}
                >
                  <h3 className="font-serif text-lg font-medium text-card-foreground">
                    연 스튜디오
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    페이드 지속 시간 미리보기
                  </p>
                  <div className="mt-3 flex gap-2">
                    <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                      Primary
                    </span>
                    <span className="inline-flex items-center rounded-full bg-secondary/10 px-2.5 py-0.5 text-xs font-medium text-secondary-foreground">
                      Secondary
                    </span>
                  </div>
                </div>
              </div>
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
