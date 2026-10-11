import { useState, useCallback, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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
import { LibraryBig, Check, Pencil, Trash2, Plus, Palette, Columns2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { ThemeColors, ThemeSettings, SectionColorMap, ThemeStyle, ButtonStyle } from "@/hooks/useTheme";
import { hexToThemeHsl, isThemeHsl, themeHslToHex } from "@/lib/palette";

export interface DesignCombo {
  id: string;
  name: string;
  description: string;
  fonts: { heading: string; body: string };
  light: ThemeColors;
  dark: Partial<ThemeColors>;
  sectionColors: SectionColorMap;
  /** Gradient stops (HSL triples) used for the hero band in preview and apply. */
  gradient: { light: [string, string]; dark: [string, string] };
  /** Buttons, radius, font scale and section spacing for this design. */
  style: Omit<ThemeStyle, "gradient">;
}

const BUTTON_LABEL: Record<string, string> = {
  solid: "채움",
  outline: "테두리",
  soft: "연한 채움",
  pill: "둥근",
};

const gradientCss = (stops: [string, string]) =>
  `linear-gradient(135deg, hsl(${stops[0]}), hsl(${stops[1]}))`;

/** Curated design combinations: palette + section colors + fonts + gradient. */
export const DESIGN_COMBOS: DesignCombo[] = [
  {
    id: "warm-clay",
    name: "웜 클레이",
    description: "테라코타 톤의 따뜻한 기본 조합",
    fonts: { heading: "Noto Serif KR", body: "Noto Sans KR" },
    light: {
      primary: "20 90% 48%",
      secondary: "0 0% 32%",
      accent: "30 60% 92%",
      background: "32 30% 97%",
      foreground: "24 20% 12%",
      headingColor: "22 40% 18%",
      bodyColor: "24 12% 25%",
      mutedColor: "24 10% 45%",
      linkColor: "20 80% 42%",
    },
    dark: {
      primary: "22 80% 58%",
      secondary: "0 0% 70%",
      accent: "22 25% 22%",
      background: "24 14% 9%",
      foreground: "30 20% 92%",
      headingColor: "30 30% 94%",
      bodyColor: "30 12% 84%",
      mutedColor: "28 8% 62%",
      linkColor: "24 80% 68%",
    },
    sectionColors: {
      hero: { light: { background: "30 45% 94%", foreground: "22 40% 18%" }, dark: { background: "22 18% 13%", foreground: "30 25% 92%" } },
      gallery_preview: { light: { background: "32 30% 97%" }, dark: { background: "24 14% 9%" } },
      studio_preview: { light: { background: "28 35% 95%" }, dark: { background: "22 12% 12%" } },
      recent_posts: { light: { background: "32 30% 97%" }, dark: { background: "24 14% 9%" } },
    },
    gradient: { light: ["30 60% 92%", "18 70% 84%"], dark: ["22 25% 20%", "14 35% 26%"] },
    style: { radius: "0.75rem", buttonStyle: "solid", fontScale: 1, spacingScale: 1 },
  },
  {
    id: "sage-linen",
    name: "세이지 리넨",
    description: "차분한 초록빛 자연 톤",
    fonts: { heading: "Libre Caslon Text", body: "Noto Sans KR" },
    light: {
      primary: "150 30% 34%",
      secondary: "150 8% 38%",
      accent: "140 25% 90%",
      background: "60 20% 97%",
      foreground: "150 15% 14%",
      headingColor: "155 25% 18%",
      bodyColor: "150 10% 26%",
      mutedColor: "150 8% 46%",
      linkColor: "150 40% 32%",
    },
    dark: {
      primary: "148 40% 55%",
      secondary: "150 6% 68%",
      accent: "152 18% 20%",
      background: "155 14% 8%",
      foreground: "140 15% 92%",
      headingColor: "140 20% 94%",
      bodyColor: "145 10% 84%",
      mutedColor: "148 8% 62%",
      linkColor: "148 45% 62%",
    },
    sectionColors: {
      hero: { light: { background: "140 25% 92%", foreground: "155 25% 18%" }, dark: { background: "155 16% 12%", foreground: "140 18% 92%" } },
      gallery_preview: { light: { background: "60 20% 97%" }, dark: { background: "155 14% 8%" } },
      studio_preview: { light: { background: "120 15% 95%" }, dark: { background: "152 14% 11%" } },
      recent_posts: { light: { background: "60 20% 97%" }, dark: { background: "155 14% 8%" } },
    },
    gradient: { light: ["140 30% 90%", "170 25% 84%"], dark: ["152 20% 18%", "170 22% 24%"] },
    style: { radius: "1rem", buttonStyle: "soft", fontScale: 1.05, spacingScale: 1.15 },
  },
  {
    id: "ink-paper",
    name: "잉크 페이퍼",
    description: "고대비 흑백 미니멀",
    fonts: { heading: "Noto Serif KR", body: "Roboto" },
    light: {
      primary: "0 0% 10%",
      secondary: "0 0% 40%",
      accent: "0 0% 93%",
      background: "0 0% 99%",
      foreground: "0 0% 8%",
      headingColor: "0 0% 6%",
      bodyColor: "0 0% 22%",
      mutedColor: "0 0% 48%",
      linkColor: "0 0% 12%",
    },
    dark: {
      primary: "0 0% 94%",
      secondary: "0 0% 66%",
      accent: "0 0% 18%",
      background: "0 0% 6%",
      foreground: "0 0% 96%",
      headingColor: "0 0% 98%",
      bodyColor: "0 0% 86%",
      mutedColor: "0 0% 60%",
      linkColor: "0 0% 92%",
    },
    sectionColors: {
      hero: { light: { background: "0 0% 95%", foreground: "0 0% 8%" }, dark: { background: "0 0% 11%", foreground: "0 0% 96%" } },
      gallery_preview: { light: { background: "0 0% 99%" }, dark: { background: "0 0% 6%" } },
      studio_preview: { light: { background: "0 0% 96%" }, dark: { background: "0 0% 10%" } },
      recent_posts: { light: { background: "0 0% 99%" }, dark: { background: "0 0% 6%" } },
    },
    gradient: { light: ["0 0% 96%", "0 0% 88%"], dark: ["0 0% 14%", "0 0% 22%"] },
    style: { radius: "0rem", buttonStyle: "outline", fontScale: 0.95, spacingScale: 1.25 },
  },
  {
    id: "dusty-rose",
    name: "더스티 로즈",
    description: "부드러운 파스텔 로즈 톤",
    fonts: { heading: "Noto Serif KR", body: "Noto Sans KR" },
    light: {
      primary: "345 45% 52%",
      secondary: "340 12% 40%",
      accent: "345 45% 93%",
      background: "350 30% 98%",
      foreground: "340 20% 14%",
      headingColor: "342 30% 20%",
      bodyColor: "340 10% 28%",
      mutedColor: "340 8% 48%",
      linkColor: "345 50% 46%",
    },
    dark: {
      primary: "345 55% 68%",
      secondary: "340 8% 68%",
      accent: "342 20% 22%",
      background: "340 14% 9%",
      foreground: "345 18% 93%",
      headingColor: "345 22% 95%",
      bodyColor: "345 10% 85%",
      mutedColor: "342 8% 62%",
      linkColor: "345 55% 72%",
    },
    sectionColors: {
      hero: { light: { background: "345 45% 94%", foreground: "342 30% 20%" }, dark: { background: "340 18% 13%", foreground: "345 20% 93%" } },
      gallery_preview: { light: { background: "350 30% 98%" }, dark: { background: "340 14% 9%" } },
      studio_preview: { light: { background: "348 35% 96%" }, dark: { background: "342 14% 12%" } },
      recent_posts: { light: { background: "350 30% 98%" }, dark: { background: "340 14% 9%" } },
    },
    gradient: { light: ["345 50% 92%", "20 55% 88%"], dark: ["342 22% 20%", "18 28% 24%"] },
    style: { radius: "1.25rem", buttonStyle: "pill", fontScale: 1.05, spacingScale: 1 },
  },
  {
    id: "midnight-blue",
    name: "미드나잇 블루",
    description: "깊은 남색의 차분한 갤러리 톤",
    fonts: { heading: "Libre Caslon Text", body: "Roboto" },
    light: {
      primary: "215 60% 40%",
      secondary: "215 12% 40%",
      accent: "212 45% 92%",
      background: "210 30% 98%",
      foreground: "215 25% 13%",
      headingColor: "215 35% 18%",
      bodyColor: "215 12% 26%",
      mutedColor: "215 10% 48%",
      linkColor: "215 65% 42%",
    },
    dark: {
      primary: "212 70% 66%",
      secondary: "215 8% 68%",
      accent: "215 25% 20%",
      background: "218 26% 8%",
      foreground: "210 20% 93%",
      headingColor: "210 25% 95%",
      bodyColor: "212 12% 85%",
      mutedColor: "213 10% 62%",
      linkColor: "212 70% 70%",
    },
    sectionColors: {
      hero: { light: { background: "212 45% 93%", foreground: "215 35% 18%" }, dark: { background: "218 28% 12%", foreground: "210 22% 93%" } },
      gallery_preview: { light: { background: "210 30% 98%" }, dark: { background: "218 26% 8%" } },
      studio_preview: { light: { background: "210 35% 96%" }, dark: { background: "218 24% 11%" } },
      recent_posts: { light: { background: "210 30% 98%" }, dark: { background: "218 26% 8%" } },
    },
    gradient: { light: ["212 50% 92%", "190 45% 88%"], dark: ["218 30% 18%", "196 35% 22%"] },
    style: { radius: "0.5rem", buttonStyle: "solid", fontScale: 1, spacingScale: 1.1 },
  },
  {
    id: "sand-mono",
    name: "샌드 모노",
    description: "모노 서체의 모던 편집 스타일",
    fonts: { heading: "Roboto Mono", body: "Noto Sans KR" },
    light: {
      primary: "40 65% 42%",
      secondary: "40 8% 38%",
      accent: "42 50% 90%",
      background: "45 35% 97%",
      foreground: "40 20% 13%",
      headingColor: "40 35% 18%",
      bodyColor: "40 10% 26%",
      mutedColor: "40 8% 47%",
      linkColor: "40 70% 38%",
    },
    dark: {
      primary: "42 75% 60%",
      secondary: "40 8% 68%",
      accent: "40 20% 20%",
      background: "40 14% 8%",
      foreground: "44 18% 93%",
      headingColor: "44 22% 95%",
      bodyColor: "44 10% 85%",
      mutedColor: "42 8% 62%",
      linkColor: "42 75% 66%",
    },
    sectionColors: {
      hero: { light: { background: "42 50% 92%", foreground: "40 35% 18%" }, dark: { background: "40 18% 12%", foreground: "44 20% 93%" } },
      gallery_preview: { light: { background: "45 35% 97%" }, dark: { background: "40 14% 8%" } },
      studio_preview: { light: { background: "44 40% 95%" }, dark: { background: "40 14% 11%" } },
      recent_posts: { light: { background: "45 35% 97%" }, dark: { background: "40 14% 8%" } },
    },
    gradient: { light: ["42 55% 90%", "24 50% 86%"], dark: ["40 22% 18%", "22 26% 22%"] },
    style: { radius: "0.25rem", buttonStyle: "outline", fontScale: 0.95, spacingScale: 0.9 },
  },
  {
    id: "plum-clay",
    name: "플럼 클레이",
    description: "따뜻한 자두빛 파스텔과 부드러운 곡선",
    fonts: { heading: "Noto Serif KR", body: "Noto Sans KR" },
    light: {
      primary: "310 38% 46%",
      secondary: "315 10% 40%",
      accent: "312 45% 93%",
      background: "320 28% 98%",
      foreground: "315 22% 14%",
      headingColor: "312 32% 20%",
      bodyColor: "315 10% 28%",
      mutedColor: "315 8% 48%",
      linkColor: "310 45% 44%",
    },
    dark: {
      primary: "310 55% 70%",
      secondary: "315 8% 68%",
      accent: "312 20% 22%",
      background: "315 16% 9%",
      foreground: "315 18% 93%",
      headingColor: "315 22% 95%",
      bodyColor: "315 10% 85%",
      mutedColor: "313 8% 62%",
      linkColor: "310 58% 74%",
    },
    sectionColors: {
      hero: { light: { background: "312 45% 94%", foreground: "312 32% 20%" }, dark: { background: "315 20% 13%", foreground: "315 20% 93%" } },
      gallery_preview: { light: { background: "320 28% 98%" }, dark: { background: "315 16% 9%" } },
      studio_preview: { light: { background: "316 34% 96%" }, dark: { background: "314 16% 12%" } },
      recent_posts: { light: { background: "320 28% 98%" }, dark: { background: "315 16% 9%" } },
    },
    gradient: { light: ["312 48% 93%", "28 55% 89%"], dark: ["315 24% 20%", "20 26% 24%"] },
    style: { radius: "1.5rem", buttonStyle: "pill", fontScale: 1.05, spacingScale: 1.1 },
  },
];

interface ComboPreviewProps {
  combo: DesignCombo;
  dark: boolean;
}

/** Miniature homepage rendering of one design combination. */
/** Preview styling of the CTA button for one combo's button treatment. */
const btnStyle = (combo: DesignCombo, p: ThemeColors): React.CSSProperties => {
  const radius = combo.style.buttonStyle === "pill" ? "9999px" : combo.style.radius ?? "0.5rem";
  const base: React.CSSProperties = { borderRadius: radius };
  switch (combo.style.buttonStyle) {
    case "outline":
      return { ...base, border: `1px solid hsl(${p.primary})`, color: `hsl(${p.primary})` };
    case "soft":
      return { ...base, backgroundColor: `hsl(${p.primary} / 0.16)`, color: `hsl(${p.primary})` };
    default:
      return { ...base, backgroundColor: `hsl(${p.primary})`, color: `hsl(${p.background})` };
  }
};

/** Real artworks + posts shown inside previews (shared, cached query). */
const usePreviewData = () =>
  useQuery({
    queryKey: ["design-library-preview-data"],
    staleTime: 1000 * 60 * 5,
    queryFn: async () => {
      const [a, p] = await Promise.all([
        supabase
          .from("gallery_artworks")
          .select("id,title,image_url,is_sold_out")
          .order("sort_order", { ascending: true })
          .limit(3),
        supabase.from("posts").select("id,title").order("created_at", { ascending: false }).limit(2),
      ]);
      return { artworks: a.data ?? [], posts: p.data ?? [] };
    },
  });

const ComboPreview = ({ combo, dark }: ComboPreviewProps) => {
  const p = dark ? { ...combo.light, ...combo.dark } : combo.light;
  const { data } = usePreviewData();
  const artworks = data?.artworks ?? [];
  const posts = data?.posts ?? [];
  const pad: React.CSSProperties = {
    paddingTop: `${0.75 * (combo.style.spacingScale ?? 1)}rem`,
    paddingBottom: `${0.75 * (combo.style.spacingScale ?? 1)}rem`,
    fontSize: `${(combo.style.fontScale ?? 1)}em`,
  };
  const sec = (key: string) => {
    const c = combo.sectionColors[key]?.[dark ? "dark" : "light"];
    return {
      backgroundColor: c?.background ? `hsl(${c.background})` : `hsl(${p.background})`,
      color: c?.foreground ? `hsl(${c.foreground})` : `hsl(${p.bodyColor ?? p.foreground})`,
    };
  };

  return (
    <div
      className="overflow-hidden rounded-md border transition-colors duration-500"
      style={{ borderColor: `hsl(${p.mutedColor ?? p.secondary} / 0.35)`, backgroundColor: `hsl(${p.background})` }}
      aria-label={`${combo.name} 미리보기`}
    >
      <div className="px-3 py-2 text-xs" style={sec("header")}>H&O · 갤러리 · 게시판</div>
      {/* hero band with gradient */}
      <div
        className="relative px-3 py-4"
        style={{ ...sec("hero"), backgroundImage: gradientCss(dark ? combo.gradient.dark : combo.gradient.light) }}
      >
        <div
          className="text-[13px] leading-tight"
          style={{ fontFamily: `'${combo.fonts.heading}', serif`, color: `hsl(${p.headingColor ?? p.foreground})` }}
        >
          연 스튜디오
        </div>
        <div
          className="mt-1 text-[10px] opacity-80"
          style={{ fontFamily: `'${combo.fonts.body}', sans-serif` }}
        >
          흙으로 빚는 조용한 시간
        </div>
        <div className="mt-2 inline-block px-2 py-[3px] text-[9px]" style={btnStyle(combo, p)}>
          클래스 예약
        </div>
      </div>

      {/* gallery preview */}
      <div className="px-3" style={{ ...pad, ...sec("gallery_preview") }}>
        <div className="mb-2 text-[10px]" style={{ fontFamily: `'${combo.fonts.heading}', serif` }}>
          작품
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {[0, 1, 2].map((i) => {
            const art = artworks[i];
            return (
              <div
                key={art?.id ?? i}
                className="relative aspect-square overflow-hidden"
                style={{
                  borderRadius: combo.style.radius ?? "0.25rem",
                  backgroundColor: `hsl(${p.accent})`,
                  border: `1px solid hsl(${p.secondary} / 0.2)`,
                }}
                title={art?.title}
              >
                {art?.image_url && (
                  <img src={art.image_url} alt={art.title} loading="lazy" className="h-full w-full object-cover" />
                )}
                {art?.is_sold_out && (
                  <span
                    className="absolute bottom-0.5 right-0.5 px-1 text-[7px] font-semibold"
                    style={{ backgroundColor: `hsl(${p.background} / 0.85)`, color: `hsl(${p.primary})` }}
                  >
                    SOLD
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* studio preview */}
      <div className="px-3" style={{ ...pad, ...sec("studio_preview") }}>
        <div className="text-[10px]" style={{ fontFamily: `'${combo.fonts.heading}', serif` }}>
          스튜디오 소개
        </div>
        <div className="mt-1 space-y-1">
          <div className="h-1.5 w-full rounded" style={{ backgroundColor: `hsl(${p.mutedColor ?? p.secondary} / 0.3)` }} />
          <div className="h-1.5 w-2/3 rounded" style={{ backgroundColor: `hsl(${p.mutedColor ?? p.secondary} / 0.2)` }} />
        </div>
      </div>

      {/* recent posts */}
      <div className="px-3" style={{ ...pad, ...sec("recent_posts") }}>
        <div className="text-[10px]" style={{ fontFamily: `'${combo.fonts.heading}', serif` }}>
          최근 소식
        </div>
        {(posts.length ? posts : [{ id: "x", title: "가을 원데이 클래스 안내" }]).map((post) => (
          <div
            key={post.id}
            className="mt-1 truncate text-[9px] underline"
            style={{ color: `hsl(${p.linkColor ?? p.primary})`, fontFamily: `'${combo.fonts.body}', sans-serif` }}
          >
            {post.title}
          </div>
        ))}
      </div>
      <div className="px-3 py-2 text-xs" style={sec("footer")}>H&O · Arts & Crafts Studio</div>
    </div>
  );
};

interface DesignLibraryProps {
  theme: ThemeSettings;
  onApply: (theme: ThemeSettings) => void;
}

/** A combo saved in the database (editable), with its row id. */
type SavedCombo = DesignCombo & { rowId: string };

/** Payload stored in theme_presets.colors for a full design combination. */
interface ComboPayload {
  kind: "design-combo";
  light: ThemeColors;
  dark: Partial<ThemeColors>;
  sectionColors: SectionColorMap;
  gradient: { light: [string, string]; dark: [string, string] };
  style: Omit<ThemeStyle, "gradient">;
}

const isComboPayload = (v: unknown): v is ComboPayload =>
  !!v && typeof v === "object" && (v as ComboPayload).kind === "design-combo";

const COLOR_FIELDS: { key: keyof ThemeColors; label: string }[] = [
  { key: "primary", label: "주요 색" },
  { key: "secondary", label: "보조 색" },
  { key: "accent", label: "강조 색" },
  { key: "background", label: "배경" },
  { key: "foreground", label: "전경" },
  { key: "headingColor", label: "제목 글자" },
  { key: "bodyColor", label: "본문 글자" },
  { key: "mutedColor", label: "흐린 글자" },
  { key: "linkColor", label: "링크" },
];

const SECTION_LABEL: Record<string, string> = {
  header: "헤더",
  hero: "히어로",
  gallery_preview: "작품 미리보기",
  studio_preview: "스튜디오 소개",
  recent_posts: "최근 소식",
  footer: "푸터",
  board: "게시판 목록",
};

/** Deep copy so editing a draft never mutates the built-in combos. */
const cloneCombo = (c: DesignCombo): DesignCombo => JSON.parse(JSON.stringify(c));

/** Design library: browse, edit, save and apply full design combinations. */
const DesignLibrary = ({ theme, onApply }: DesignLibraryProps) => {
  const [previewDark, setPreviewDark] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareIds, setCompareIds] = useState<[string, string]>([DESIGN_COMBOS[0].id, DESIGN_COMBOS[1].id]);
  const [appliedId, setAppliedId] = useState<string | null>(null);
  const [saved, setSaved] = useState<SavedCombo[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState<DesignCombo | null>(null);
  const [draftRowId, setDraftRowId] = useState<string | null>(null);
  const [draftDark, setDraftDark] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SavedCombo | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("theme_presets")
      .select("id,name,description,colors,fonts,created_at")
      .order("created_at", { ascending: false });
    if (!error && data) {
      const combos: SavedCombo[] = [];
      for (const row of data) {
        const payload = row.colors as unknown;
        if (!isComboPayload(payload)) continue;
        combos.push({
          rowId: row.id,
          id: row.id,
          name: row.name,
          description: row.description ?? "",
          fonts: row.fonts as unknown as DesignCombo["fonts"],
          light: payload.light,
          dark: payload.dark,
          sectionColors: payload.sectionColors,
          gradient: payload.gradient,
          style: payload.style,
        });
      }
      setSaved(combos);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const apply = (combo: DesignCombo) => {
    setAppliedId(combo.id);
    onApply({
      ...theme,
      colors: { ...combo.light },
      darkColors: { ...combo.dark },
      fonts: { ...combo.fonts },
      sectionColors: { ...combo.sectionColors },
      style: { ...combo.style, gradient: combo.gradient },
    });
  };

  const openEditor = (combo: DesignCombo, rowId: string | null, copy = false) => {
    const c = cloneCombo(combo);
    if (copy) c.name = `${combo.name} 복사본`;
    setDraft(c);
    setDraftRowId(rowId);
    setDraftDark(false);
  };

  const createPalette = () => {
    const base = DESIGN_COMBOS[0];
    const light = { ...base.light, ...theme.colors };
    const dark = { ...base.dark, ...theme.darkColors };
    openEditor({
      ...cloneCombo(base),
      id: `new-${Date.now()}`,
      name: "",
      description: "",
      fonts: { ...theme.fonts },
      light,
      dark,
      sectionColors: {},
      gradient: {
        light: [light.accent, light.background],
        dark: [dark.accent ?? base.dark.accent ?? base.gradient.dark[0], dark.background ?? base.gradient.dark[1]],
      },
      style: {
        radius: theme.style?.radius ?? base.style.radius,
        buttonStyle: theme.style?.buttonStyle ?? base.style.buttonStyle,
        fontScale: theme.style?.fontScale ?? base.style.fontScale,
        spacingScale: theme.style?.spacingScale ?? base.style.spacingScale,
      },
    }, null);
  };

  const patchDraft = (patch: Partial<DesignCombo>) =>
    setDraft((d) => (d ? { ...d, ...patch } : d));

  const patchColor = (mode: "light" | "dark", key: keyof ThemeColors, value: string) =>
    setDraft((d) =>
      d
        ? mode === "light"
          ? { ...d, light: { ...d.light, [key]: value } }
          : { ...d, dark: { ...d.dark, [key]: value || undefined } }
        : d,
    );

  const patchSection = (
    section: string,
    mode: "light" | "dark",
    field: "background" | "foreground",
    value: string,
  ) =>
    setDraft((d) => {
      if (!d) return d;
      const entry = d.sectionColors[section] ?? {};
      return {
        ...d,
        sectionColors: {
          ...d.sectionColors,
          [section]: { ...entry, [mode]: { ...(entry[mode] ?? {}), [field]: value || undefined } },
        },
      };
    });

  const patchGradient = (mode: "light" | "dark", index: 0 | 1, value: string) =>
    setDraft((d) => {
      if (!d) return d;
      const stops = [...d.gradient[mode]] as [string, string];
      stops[index] = value;
      return { ...d, gradient: { ...d.gradient, [mode]: stops } };
    });

  const saveDraft = async (applyAfter: boolean) => {
    if (!draft) return;
    const name = draft.name.trim();
    if (!name) {
      toast({ title: "이름을 입력하세요", variant: "destructive" });
      return;
    }
    const colorValues = [
      ...Object.values(draft.light),
      ...Object.values(draft.dark),
      ...Object.values(draft.sectionColors).flatMap((section) =>
        [section.light?.background, section.light?.foreground, section.dark?.background, section.dark?.foreground]),
      ...draft.gradient.light,
      ...draft.gradient.dark,
    ].filter((value): value is string => !!value);
    if (colorValues.some((value) => !isThemeHsl(value))) {
      toast({ title: "색상 값을 확인해 주세요", description: "색상을 다시 선택하거나 HSL 형식으로 입력해 주세요.", variant: "destructive" });
      return;
    }
    setBusy(true);
    try {
      const payload: ComboPayload = {
        kind: "design-combo",
        light: draft.light,
        dark: draft.dark,
        sectionColors: draft.sectionColors,
        gradient: draft.gradient,
        style: draft.style,
      };
      const row = {
        name,
        description: draft.description.trim() || null,
        colors: payload as unknown as never,
        fonts: draft.fonts as unknown as never,
      };
      if (draftRowId) {
        const { error } = await supabase.from("theme_presets").update(row).eq("id", draftRowId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("theme_presets").insert([row]);
        if (error) throw error;
      }
      toast({ title: "디자인 조합이 저장되었습니다", description: name });
      await load();
      if (applyAfter) apply({ ...draft, name });
      setDraft(null);
      setDraftRowId(null);
    } catch (e) {
      console.error(e);
      toast({ title: "저장 실패", description: "다시 시도해 주세요", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const removeCombo = async () => {
    if (!deleteTarget) return;
    const { error } = await supabase.from("theme_presets").delete().eq("id", deleteTarget.rowId);
    if (error) {
      toast({ title: "삭제 실패", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "삭제되었습니다" });
      load();
    }
    setDeleteTarget(null);
  };

  const allCombos = [...saved, ...DESIGN_COMBOS];

  const renderCard = (combo: DesignCombo, rowId: string | null) => (
    <div key={combo.id} className="rounded-lg border bg-card p-3">
      <ComboPreview combo={combo} dark={previewDark} />
      <div className="mt-3 flex items-start justify-between gap-2">
        <div>
          <div className="text-sm font-medium">{combo.name}</div>
          <div className="text-xs text-muted-foreground">{combo.description}</div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {rowId && (
            <Badge variant="outline" className="text-[10px]">
              저장됨
            </Badge>
          )}
          {appliedId === combo.id && (
            <Badge variant="secondary" className="gap-1 text-[10px]">
              <Check className="h-3 w-3" /> 적용됨
            </Badge>
          )}
        </div>
      </div>
      <div className="mt-2 flex items-center gap-1">
        {[combo.light.primary, combo.light.secondary, combo.light.accent, combo.light.background].map((c, i) => (
          <span
            key={i}
            className="h-4 w-4 rounded-full border"
            style={{ backgroundColor: `hsl(${c})` }}
            aria-hidden
          />
        ))}
        <span className="ml-2 truncate text-[10px] text-muted-foreground">
          {combo.fonts.heading} / {combo.fonts.body}
        </span>
      </div>
      <div className="mt-1 text-[10px] text-muted-foreground">
        버튼 {BUTTON_LABEL[combo.style.buttonStyle ?? "solid"]} · 모서리 {combo.style.radius ?? "0.5rem"} · 글자 {Math.round((combo.style.fontScale ?? 1) * 100)}% · 여백 {Math.round((combo.style.spacingScale ?? 1) * 100)}%
      </div>
      <div className="mt-3 flex gap-2">
        <Button size="sm" variant="outline" aria-label={`${combo.name} 비교`} title="조합 비교" onClick={() => { setCompareIds([combo.id, allCombos.find((c) => c.id !== combo.id)?.id ?? combo.id]); setCompareOpen(true); }}><Columns2 className="h-4 w-4" /></Button>
        <Button size="sm" variant="secondary" className="flex-1" onClick={() => apply(combo)}>
          적용
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => openEditor(combo, rowId, !rowId)}
          aria-label={`${combo.name} 수정`}
        >
          <Pencil className="h-4 w-4" />
        </Button>
        {rowId && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setDeleteTarget(combo as SavedCombo)}
            aria-label={`${combo.name} 삭제`}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-4 space-y-0">
        <CardTitle className="flex items-center gap-2">
          <LibraryBig className="h-5 w-5" />
          디자인 라이브러리
        </CardTitle>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => setCompareOpen(true)}><Columns2 className="mr-1 h-4 w-4" />조합 비교</Button>
          <Button size="sm" onClick={createPalette}>
            <Plus className="mr-1 h-4 w-4" /> 팔레트 만들기
          </Button>
          <Label htmlFor="lib-preview-dark" className="text-xs text-muted-foreground">
            다크 미리보기
          </Label>
          <Switch id="lib-preview-dark" checked={previewDark} onCheckedChange={setPreviewDark} />
        </div>
      </CardHeader>
      <CardContent>
        <p className="mb-4 text-sm text-muted-foreground">
          색상 팔레트, 섹션 색상, 폰트, 그라데이션을 조합한 디자인입니다. 수정한 조합은 데이터베이스에 저장되어 다른 브라우저에서도 그대로 열립니다.
        </p>

        {saved.length > 0 && (
          <>
            <h3 className="mb-2 text-sm font-medium">내 조합</h3>
            <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {saved.map((c) => renderCard(c, c.rowId))}
            </div>
          </>
        )}
        {loading && <p className="mb-4 text-xs text-muted-foreground">저장된 조합 불러오는 중…</p>}

        <h3 className="mb-2 text-sm font-medium">기본 조합</h3>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {DESIGN_COMBOS.map((combo) => renderCard(combo, null))}
        </div>
      </CardContent>

      <Dialog open={compareOpen} onOpenChange={setCompareOpen}>
        <DialogContent className="max-h-[90vh] max-w-5xl overflow-y-auto">
          <DialogHeader><DialogTitle>조합 비교</DialogTitle></DialogHeader>
          <div className="flex items-center gap-2"><Label htmlFor="compare-dark">다크 미리보기</Label><Switch id="compare-dark" checked={previewDark} onCheckedChange={setPreviewDark} /></div>
          <div className="grid grid-cols-2 gap-3 sm:gap-6">
            {compareIds.map((id, index) => {
              const combo = allCombos.find((c) => c.id === id) ?? DESIGN_COMBOS[index];
              const palette = previewDark ? { ...combo.light, ...combo.dark } : combo.light;
              return <div key={index} className="min-w-0 space-y-3">
                <Label htmlFor={`compare-${index}`}>{index === 0 ? "왼쪽 조합" : "오른쪽 조합"}</Label>
                <select id={`compare-${index}`} className="h-10 w-full rounded-md border border-input bg-background px-2 text-sm" value={combo.id} onChange={(e) => setCompareIds((ids) => index === 0 ? [e.target.value, ids[1]] : [ids[0], e.target.value])}>
                  {allCombos.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <ComboPreview combo={combo} dark={previewDark} />
                <dl className="space-y-2 break-words text-xs">
                  <div><dt className="text-muted-foreground">텍스트</dt><dd>{palette.headingColor ?? palette.foreground} / {palette.bodyColor ?? palette.foreground}</dd></div>
                  <div><dt className="text-muted-foreground">버튼 · 모서리</dt><dd>{BUTTON_LABEL[combo.style.buttonStyle ?? "solid"]} · {combo.style.radius ?? "0.5rem"}</dd></div>
                  <div><dt className="text-muted-foreground">폰트</dt><dd>{combo.fonts.heading}<br />{combo.fonts.body}</dd></div>
                  <div><dt className="text-muted-foreground">글자 · 여백</dt><dd>{Math.round((combo.style.fontScale ?? 1) * 100)}% · {Math.round((combo.style.spacingScale ?? 1) * 100)}%</dd></div>
                  <div><dt className="text-muted-foreground">그라데이션</dt><dd>{combo.gradient[previewDark ? "dark" : "light"].join(" → ")}</dd></div>
                  {Object.entries(SECTION_LABEL).map(([key, label]) => <div key={key}><dt className="text-muted-foreground">{label}</dt><dd>{combo.sectionColors[key]?.[previewDark ? "dark" : "light"]?.background ?? palette.background} / {combo.sectionColors[key]?.[previewDark ? "dark" : "light"]?.foreground ?? palette.foreground}</dd></div>)}
                </dl>
              </div>;
            })}
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setCompareOpen(false)}>닫기</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Editor */}
      <Dialog open={!!draft} onOpenChange={(o) => !o && setDraft(null)}>
        <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Palette className="h-5 w-5" />{draftRowId ? "디자인 조합 수정" : "팔레트 만들기"}</DialogTitle>
          </DialogHeader>
          {draft && (
            <div className="grid gap-6 md:grid-cols-[1fr_260px]">
              <div className="space-y-5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="combo-name">이름</Label>
                    <Input
                      id="combo-name"
                      value={draft.name}
                      onChange={(e) => patchDraft({ name: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="combo-desc">설명</Label>
                    <Input
                      id="combo-desc"
                      value={draft.description}
                      onChange={(e) => patchDraft({ description: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="combo-fh">제목 글꼴</Label>
                    <Input
                      id="combo-fh"
                      value={draft.fonts.heading}
                      onChange={(e) => patchDraft({ fonts: { ...draft.fonts, heading: e.target.value } })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="combo-fb">본문 글꼴</Label>
                    <Input
                      id="combo-fb"
                      value={draft.fonts.body}
                      onChange={(e) => patchDraft({ fonts: { ...draft.fonts, body: e.target.value } })}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Label htmlFor="combo-dark" className="text-xs text-muted-foreground">
                    다크 값 편집
                  </Label>
                  <Switch id="combo-dark" checked={draftDark} onCheckedChange={setDraftDark} />
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  {COLOR_FIELDS.map(({ key, label }) => {
                    const value = (draftDark ? draft.dark[key] : draft.light[key]) ?? "";
                    return (
                      <div key={key} className="space-y-1">
                        <Label htmlFor={`c-${key}`} className="text-xs">
                          {label}
                        </Label>
                        <div className="flex items-center gap-2">
                          <Input
                            type="color"
                            className="h-9 w-11 shrink-0 cursor-pointer p-1"
                            aria-label={`${draftDark ? "다크" : "라이트"} ${label} 색 선택`}
                            value={themeHslToHex(value || draft.light[key] || "0 0% 50%")}
                            onChange={(e) => patchColor(draftDark ? "dark" : "light", key, hexToThemeHsl(e.target.value))}
                          />
                          <Input
                            id={`c-${key}`}
                            value={value}
                            placeholder="예: 20 90% 48%"
                            onChange={(e) => patchColor(draftDark ? "dark" : "light", key, e.target.value)}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-2">
                  <Label className="text-xs">히어로 그라데이션 ({draftDark ? "다크" : "라이트"})</Label>
                  <div className="flex gap-2">
                    {[0, 1].map((i) => (
                      <div key={i} className="flex min-w-0 flex-1 items-center gap-1">
                        <Input
                          type="color"
                          className="h-9 w-11 shrink-0 cursor-pointer p-1"
                          aria-label={`${draftDark ? "다크" : "라이트"} 그라데이션 ${i + 1} 색 선택`}
                          value={themeHslToHex(draft.gradient[draftDark ? "dark" : "light"][i as 0 | 1])}
                          onChange={(e) => patchGradient(draftDark ? "dark" : "light", i as 0 | 1, hexToThemeHsl(e.target.value))}
                        />
                        <Input
                          aria-label={`${draftDark ? "다크" : "라이트"} 그라데이션 ${i + 1} HSL`}
                          value={draft.gradient[draftDark ? "dark" : "light"][i as 0 | 1]}
                          onChange={(e) => patchGradient(draftDark ? "dark" : "light", i as 0 | 1, e.target.value)}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs">섹션 배경·글자 ({draftDark ? "다크" : "라이트"})</Label>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {Object.keys(SECTION_LABEL).map((key) => (
                      <div key={key} className="space-y-1">
                        <span className="text-[11px] text-muted-foreground">{SECTION_LABEL[key]}</span>
                        <div className="flex items-center gap-1">
                          <Input
                            type="color"
                            className="h-9 w-11 shrink-0 cursor-pointer p-1"
                            aria-label={`${draftDark ? "다크" : "라이트"} ${SECTION_LABEL[key]} 배경 색 선택`}
                            value={themeHslToHex(draft.sectionColors[key]?.[draftDark ? "dark" : "light"]?.background ?? (draftDark ? draft.dark.background : draft.light.background) ?? "0 0% 50%")}
                            onChange={(e) => patchSection(key, draftDark ? "dark" : "light", "background", hexToThemeHsl(e.target.value))}
                          />
                          <Input
                            aria-label={`${draftDark ? "다크" : "라이트"} ${SECTION_LABEL[key]} 배경 HSL`}
                            value={draft.sectionColors[key]?.[draftDark ? "dark" : "light"]?.background ?? ""}
                            placeholder="비우면 기본 배경"
                            onChange={(e) => patchSection(key, draftDark ? "dark" : "light", "background", e.target.value)}
                          />
                        </div>
                        <div className="flex items-center gap-1">
                          <Input type="color" className="h-9 w-11 shrink-0 cursor-pointer p-1" aria-label={`${draftDark ? "다크" : "라이트"} ${SECTION_LABEL[key]} 글자 색 선택`} value={themeHslToHex(draft.sectionColors[key]?.[draftDark ? "dark" : "light"]?.foreground ?? draft.light.foreground)} onChange={(e) => patchSection(key, draftDark ? "dark" : "light", "foreground", hexToThemeHsl(e.target.value))} />
                          <Input aria-label={`${draftDark ? "다크" : "라이트"} ${SECTION_LABEL[key]} 글자 HSL`} placeholder="비우면 기본 글자" value={draft.sectionColors[key]?.[draftDark ? "dark" : "light"]?.foreground ?? ""} onChange={(e) => patchSection(key, draftDark ? "dark" : "light", "foreground", e.target.value)} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="s-radius" className="text-xs">
                      모서리 (예: 1rem)
                    </Label>
                    <Input
                      id="s-radius"
                      value={draft.style.radius ?? ""}
                      onChange={(e) => patchDraft({ style: { ...draft.style, radius: e.target.value } })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="s-btn" className="text-xs">
                      버튼 스타일
                    </Label>
                    <select
                      id="s-btn"
                      className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                      value={draft.style.buttonStyle ?? "solid"}
                      onChange={(e) =>
                        patchDraft({
                          style: { ...draft.style, buttonStyle: e.target.value as ButtonStyle },
                        })
                      }
                    >
                      {Object.entries(BUTTON_LABEL).map(([v, l]) => (
                        <option key={v} value={v}>
                          {l}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="s-font" className="text-xs">
                      글자 크기 {Math.round((draft.style.fontScale ?? 1) * 100)}%
                    </Label>
                    <Input
                      id="s-font"
                      type="number"
                      step="0.05"
                      min="0.85"
                      max="1.2"
                      value={draft.style.fontScale ?? 1}
                      onChange={(e) =>
                        patchDraft({ style: { ...draft.style, fontScale: Number(e.target.value) } })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="s-space" className="text-xs">
                      여백 {Math.round((draft.style.spacingScale ?? 1) * 100)}%
                    </Label>
                    <Input
                      id="s-space"
                      type="number"
                      step="0.05"
                      min="0.7"
                      max="1.5"
                      value={draft.style.spacingScale ?? 1}
                      onChange={(e) =>
                        patchDraft({ style: { ...draft.style, spacingScale: Number(e.target.value) } })
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs text-muted-foreground">미리보기</span>
                <ComboPreview combo={draft} dark={draftDark} />
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setDraft(null)} disabled={busy}>
              취소
            </Button>
            <Button variant="secondary" onClick={() => saveDraft(false)} disabled={busy}>
              저장
            </Button>
            <Button onClick={() => saveDraft(true)} disabled={busy}>
              저장하고 적용
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>이 조합을 삭제할까요?</AlertDialogTitle>
            <AlertDialogDescription>
              "{deleteTarget?.name}" 조합이 영구히 삭제됩니다. 현재 사이트 테마는 그대로 유지됩니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction onClick={removeCombo}>삭제</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
};

export default DesignLibrary;
