import { useState, useRef } from "react";
import { useTheme, ThemeSettings, ThemeColors, HomepageLayout } from "@/hooks/useTheme";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { Save, Sun, Moon, Upload, Sparkles, GripVertical, Eye } from "lucide-react";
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

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAiLoading(true);
    try {
      // Upload image to storage
      const filePath = `theme-analysis/${Date.now()}-${file.name}`;
      const { error: uploadError } = await supabase.storage
        .from("images")
        .upload(filePath, file);
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from("images")
        .getPublicUrl(filePath);

      // Call AI edge function
      const { data, error } = await supabase.functions.invoke("analyze-theme", {
        body: { imageUrl: urlData.publicUrl },
      });

      if (error) throw error;

      if (data?.theme) {
        const newTheme: ThemeSettings = {
          ...theme,
          colors: data.theme.colors,
        };
        setTheme(newTheme);
        toast({ title: "AI 테마가 생성되었습니다", description: "미리보기를 확인 후 저장하세요" });
      }
    } catch (err) {
      console.error(err);
      toast({ title: "이미지 분석에 실패했습니다", variant: "destructive" });
    }
    setAiLoading(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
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
        <CardContent>
          <p className="mb-4 text-sm text-muted-foreground">
            이미지를 업로드하면 AI가 색상 팔레트를 분석하여 테마를 자동 생성합니다
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleImageUpload}
          />
          <Button
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            disabled={aiLoading}
          >
            {aiLoading ? (
              <>
                <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                분석 중...
              </>
            ) : (
              <>
                <Upload className="mr-2 h-4 w-4" />
                이미지 업로드
              </>
            )}
          </Button>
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
