import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { DESIGN_COMBOS } from "@/components/admin/theme/DesignLibrary";
import { useTheme, type ButtonStyle, type ThemeSettings } from "@/hooks/useTheme";
import { Button } from "@/components/ui/button";
import { Check, Loader2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { themeHslToHex } from "@/lib/palette";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const RADII = ["0rem", "0.25rem", "0.5rem", "0.75rem", "1rem"];
const BUTTONS: { value: ButtonStyle; label: string }[] = [
  { value: "solid", label: "채움" },
  { value: "outline", label: "테두리" },
  { value: "soft", label: "연한 채움" },
  { value: "pill", label: "둥근" },
];

const Story = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-3" style={{ borderTop: "1px solid hsl(var(--sb-fg) / 0.12)", paddingTop: "1.25rem" }}>
    <h3 className="text-xs uppercase tracking-widest" style={{ color: "hsl(var(--sb-fg) / 0.6)" }}>{title}</h3>
    {children}
  </section>
);

const AdminStorybook = () => {
  const { theme, setTheme, saveTheme } = useTheme();
  const [saving, setSaving] = useState(false);
  const [comboId, setComboId] = useState(DESIGN_COMBOS[0].id);
  const [dark, setDark] = useState(false);
  const combo = DESIGN_COMBOS.find((c) => c.id === comboId) ?? DESIGN_COMBOS[0];
  const [fontScale, setFontScale] = useState<number | null>(null);
  const [radius, setRadius] = useState<string | null>(null);
  const [btn, setBtn] = useState<ButtonStyle | null>(null);

  const scale = fontScale ?? combo.style.fontScale ?? 1;
  const r = radius ?? combo.style.radius ?? "0.5rem";
  const buttonStyle = btn ?? combo.style.buttonStyle ?? "solid";
  const c = { ...combo.light, ...(dark ? combo.dark : {}) };
  const mode = dark ? "dark" : "light";
  const grad = combo.gradient[mode];
  const sec = (key: string) => combo.sectionColors[key]?.[mode];

  const vars = useMemo(
    () =>
      ({
        "--sb-bg": c.background,
        "--sb-fg": c.foreground,
        "--sb-primary": c.primary,
        "--sb-secondary": c.secondary,
        "--sb-accent": c.accent,
        "--sb-heading": c.headingColor ?? c.foreground,
        "--sb-muted": c.mutedColor ?? c.foreground,
        "--primary": c.primary,
        "--background": c.background,
        "--foreground": c.foreground,
        "--input": c.foreground + " / 0.2",
        "--border": c.foreground + " / 0.15",
        "--ring": c.primary,
        "--radius": r,
        background: `hsl(${c.background})`,
        color: `hsl(${c.foreground})`,
        fontFamily: `'${combo.fonts.body}', sans-serif`,
        fontSize: `${16 * scale}px`,
        borderRadius: r,
      }) as CSSProperties,
    [c, r, scale, combo.fonts.body],
  );

  const heading: CSSProperties = { fontFamily: `'${combo.fonts.heading}', serif`, color: "hsl(var(--sb-heading))" };

  const btnStyle = (kind: "primary" | "secondary"): CSSProperties => {
    const col = kind === "primary" ? "var(--sb-primary)" : "var(--sb-secondary)";
    const base: CSSProperties = {
      display: "inline-flex", alignItems: "center", padding: "0.55em 1.2em", fontSize: "0.875em",
      borderRadius: buttonStyle === "pill" ? 9999 : r, border: "1px solid transparent",
    };
    if (buttonStyle === "outline") return { ...base, color: `hsl(${col})`, borderColor: `hsl(${col})` };
    if (buttonStyle === "soft") return { ...base, color: `hsl(${col})`, background: `hsl(${col} / 0.14)` };
    return { ...base, color: `hsl(var(--sb-bg))`, background: `hsl(${col})` };
  };

  const applyDesign = async () => {
    const next: ThemeSettings = {
      ...theme,
      colors: combo.light,
      darkColors: combo.dark,
      fonts: combo.fonts,
      sectionColors: combo.sectionColors,
      style: { ...combo.style, radius: r, buttonStyle, fontScale: scale, gradient: combo.gradient },
    };
    setSaving(true);
    try {
      await saveTheme(next);
      setTheme(next);
      toast({ title: "디자인이 저장되고 사이트에 적용되었습니다", description: combo.name });
    } catch {
      toast({ title: "디자인 저장 실패", description: "다시 시도해 주세요.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const swatches: [string, string | undefined][] = [
    ["주요", c.primary], ["보조", c.secondary], ["강조", c.accent], ["배경", c.background], ["전경", c.foreground],
    ["제목", c.headingColor], ["본문", c.bodyColor], ["흐린 글자", c.mutedColor], ["링크", c.linkColor],
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl">디자인 스토리북</h1>

      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">컨트롤</CardTitle></CardHeader>
        <CardContent className="grid gap-5 md:grid-cols-5">
          <div className="space-y-2 md:col-span-2">
            <Label>팔레트 조합</Label>
            <Select value={comboId} onValueChange={(v) => { setComboId(v); setFontScale(null); setRadius(null); setBtn(null); }}>
              <SelectTrigger aria-label="팔레트 조합"><SelectValue /></SelectTrigger>
              <SelectContent>{DESIGN_COMBOS.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>모서리</Label>
            <Select value={r} onValueChange={setRadius}>
              <SelectTrigger aria-label="모서리"><SelectValue /></SelectTrigger>
              <SelectContent>{RADII.map((x) => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>버튼 스타일</Label>
            <Select value={buttonStyle} onValueChange={(v) => setBtn(v as ButtonStyle)}>
              <SelectTrigger aria-label="버튼 스타일"><SelectValue /></SelectTrigger>
              <SelectContent>{BUTTONS.map((b) => <SelectItem key={b.value} value={b.value}>{b.label}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2 pt-6">
            <Switch id="sb-dark" checked={dark} onCheckedChange={setDark} />
            <Label htmlFor="sb-dark">다크 모드</Label>
          </div>
          <div className="md:col-span-3 flex items-end justify-end">
            <Button onClick={applyDesign} disabled={saving}>
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
              저장하고 적용
            </Button>
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label>글자 크기 ×{scale.toFixed(2)}</Label>
            <Slider min={0.85} max={1.2} step={0.05} value={[scale]} onValueChange={([v]) => setFontScale(v)} />
          </div>
        </CardContent>
      </Card>

      <div data-storybook className="space-y-8 border p-6 md:p-8" style={vars}>
        <div>
          <h2 className="text-2xl" style={heading}>{combo.name}</h2>
          <p style={{ color: "hsl(var(--sb-muted))" }}>{combo.description} · {combo.fonts.heading} / {combo.fonts.body}</p>
        </div>

        <Story title="색상">
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-9">
            {swatches.filter(([, v]) => v).map(([name, v]) => (
              <div key={name} className="text-xs">
                <div className="h-14 border" style={{ background: `hsl(${v})`, borderRadius: r }} />
                <p className="mt-1">{name}</p>
                <p style={{ color: "hsl(var(--sb-muted))" }}>{themeHslToHex(v ?? c.foreground)}</p>
              </div>
            ))}
          </div>
        </Story>

        <Story title="타이포그래피">
          <p className="text-4xl" style={heading}>손으로 빚은 흙의 온기</p>
          <p className="text-2xl" style={heading}>도예 공방 H&O 연 스튜디오</p>
          <p>1992년부터 이어온 공방에서 도자기와 테라코타 작품을 만듭니다. 본문 글자는 이렇게 보입니다.</p>
          <p className="text-sm" style={{ color: "hsl(var(--sb-muted))" }}>보조 설명 글자 · 작성일 2026.11.23</p>
          <a href="#" onClick={(e) => e.preventDefault()} style={{ color: `hsl(${c.linkColor ?? c.primary})`, textDecoration: "underline" }}>링크 글자</a>
        </Story>

        <Story title="버튼">
          <div className="flex flex-wrap gap-3">
            <span style={btnStyle("primary")}>예약하기</span>
            <span style={btnStyle("secondary")}>구매 문의</span>
            <span style={{ ...btnStyle("primary"), opacity: 0.5 }}>비활성</span>
          </div>
        </Story>

        <Story title="배지 · 입력">
          <div className="flex flex-wrap gap-2">
            <Badge style={{ background: `hsl(${c.primary})`, color: `hsl(${c.background})` }}>공지</Badge>
            <Badge variant="outline" style={{ color: `hsl(${c.foreground})` }}>도자기</Badge>
            <Badge style={{ background: `hsl(${c.accent})`, color: `hsl(${c.foreground})` }}>Sold Out</Badge>
          </div>
          <div className="grid max-w-xl gap-3">
            <Input placeholder="이름" style={{ background: "transparent", color: "inherit" }} />
            <Textarea placeholder="문의 내용" style={{ background: "transparent", color: "inherit" }} />
          </div>
        </Story>

        <Story title="카드">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="overflow-hidden border" style={{ borderRadius: r }}>
              <div className="aspect-[4/3]" style={{ background: `linear-gradient(135deg, hsl(${c.accent}), hsl(${c.secondary}))` }} />
              <div className="p-3">
                <p style={heading}>윤동주 합죽선</p>
                <p className="text-sm" style={{ color: "hsl(var(--sb-muted))" }}>부채 · 2024</p>
              </div>
            </div>
            <div className="border p-4 md:col-span-2" style={{ borderRadius: r }}>
              {["추석 연휴 휴무 안내", "창업패키지 모집 안내", "상품판매종료"].map((t, i) => (
                <div key={t} className="flex justify-between py-2 text-sm" style={{ borderBottom: i < 2 ? "1px solid hsl(var(--sb-fg) / 0.1)" : undefined }}>
                  <span>{i === 0 && <span style={{ color: `hsl(${c.primary})` }}>[공지] </span>}{t}</span>
                  <span style={{ color: "hsl(var(--sb-muted))" }}>2026.11.{20 - i}</span>
                </div>
              ))}
            </div>
          </div>
        </Story>

        <Story title="섹션 미리보기">
          <div className="overflow-hidden border" style={{ borderRadius: r }}>
            <div className="flex items-center justify-between px-5 py-3 text-sm" style={{ background: `hsl(${sec("header")?.background ?? c.background})`, color: `hsl(${sec("header")?.foreground ?? c.foreground})` }}>
              <span style={{ fontFamily: heading.fontFamily }}>H&O</span>
              <span className="space-x-4"><span>스튜디오</span><span>갤러리</span><span>게시판</span></span>
            </div>
            <div className="px-5 py-12 text-center" style={{ backgroundImage: `linear-gradient(135deg, hsl(${grad[0]}), hsl(${grad[1]}))`, color: `hsl(${sec("hero")?.foreground ?? c.foreground})` }}>
              <p className="text-3xl" style={{ fontFamily: heading.fontFamily }}>연 스튜디오</p>
              <p className="mt-2 text-sm">서울 관악구 도예 공방</p>
              <span className="mt-4" style={btnStyle("primary")}>둘러보기</span>
            </div>
            <div className="px-5 py-6 text-sm" style={{ background: `hsl(${sec("gallery_preview")?.background ?? c.background})` }}>갤러리 · 최근 소식 영역 배경</div>
            <div className="px-5 py-4 text-xs" style={{ background: `hsl(${sec("footer")?.background ?? c.secondary})`, color: `hsl(${sec("footer")?.foreground ?? c.background})` }}>
              © H&O 연 스튜디오 · 서울 관악구 낙성대로 3길 17-6
            </div>
          </div>
        </Story>
      </div>
    </div>
  );
};

export default AdminStorybook;
