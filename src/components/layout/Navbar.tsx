import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, LogIn, LogOut, Settings, CalendarCheck, Sun, Moon, Monitor } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";
import { useTheme, ThemeMode } from "@/hooks/useTheme";
import logoHno from "@/assets/logo-hno.png";

const navItems = [
  { label: "홈", path: "/" },
  { label: "스튜디오", path: "/studio" },
  { label: "프로그램", path: "/program" },
  { label: "갤러리", path: "/gallery" },
  { label: "게시판", path: "/board" },
];

const modeOptions: { value: ThemeMode; label: string; icon: React.ReactNode }[] = [
  { value: "light", label: "라이트", icon: <Sun className="h-4 w-4" /> },
  { value: "dark", label: "다크", icon: <Moon className="h-4 w-4" /> },
  { value: "system", label: "시스템", icon: <Monitor className="h-4 w-4" /> },
];

const ThemeModeIcon = ({ mode }: { mode: ThemeMode }) => {
  switch (mode) {
    case "light":
      return <Sun className="h-4 w-4" />;
    case "dark":
      return <Moon className="h-4 w-4" />;
    case "system":
    default:
      return <Monitor className="h-4 w-4" />;
  }
};

const Navbar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const { user, isAdmin, signOut } = useAuth();
  const { theme, isDark, setMode } = useTheme();

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const modeLabel = modeOptions.find((o) => o.value === theme.mode)?.label ?? "시스템";

  return (
    <header data-section="header" className="theme-transition sticky top-0 z-50 w-full border-b border-border/50 bg-background/80 backdrop-blur-md">
      <nav className="container mx-auto flex h-16 items-center justify-between px-4 md:px-8">
        <Link to="/" className="flex items-center">
          <img src={logoHno} alt="H&O 로고" className="h-8" />
        </Link>

        {/* Desktop */}
        <div className="hidden items-center gap-8 md:flex">
          <ul className="flex items-center gap-8">
            {navItems.map((item) => (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className={`text-sm font-medium tracking-wide transition-colors hover:text-foreground ${
                    location.pathname === item.path
                      ? "text-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <Select
            value={theme.mode}
            onValueChange={(v) => setMode(v as ThemeMode)}
            aria-label="테마 모드 선택"
          >
            <SelectTrigger className="h-9 w-[160px] shrink-0 gap-2 border-none bg-transparent px-2 hover:bg-muted focus:ring-0 focus:ring-offset-0">
              <ThemeModeIcon mode={theme.mode} />
              <SelectValue placeholder="테마 선택" />
            </SelectTrigger>
            <SelectContent>
              {modeOptions.map((option) => (
                <SelectItem key={option.value} value={option.value} className="gap-2">
                  <span className="flex items-center gap-2">
                    {option.icon}
                    {option.label}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {user ? (
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="sm" onClick={() => navigate("/my-reservations")}>
                <CalendarCheck className="mr-1 h-4 w-4" />
                내 예약
              </Button>
              {isAdmin && (
                <Button variant="ghost" size="sm" onClick={() => navigate("/admin")}>
                  <Settings className="mr-1 h-4 w-4" />
                  관리
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={handleSignOut}>
                <LogOut className="mr-1 h-4 w-4" />
                로그아웃
              </Button>
            </div>
          ) : (
            <Button variant="ghost" size="sm" onClick={() => navigate("/auth")}>
              <LogIn className="mr-1 h-4 w-4" />
              로그인
            </Button>
          )}
        </div>

        {/* Mobile */}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild className="md:hidden">
            <Button variant="ghost" size="icon" aria-label="메뉴 열기">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-64">
            <div className="mt-8 flex flex-col gap-6">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setOpen(false)}
                  className={`font-serif text-lg tracking-wide transition-colors hover:text-foreground ${
                    location.pathname === item.path
                      ? "text-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
              <div className="border-t border-border pt-4">
                <div className="mb-4 flex items-center gap-2">
                  <ThemeModeIcon mode={theme.mode} />
                  <span className="text-sm text-muted-foreground">{modeLabel}</span>
                </div>
                <div className="mb-4 flex flex-wrap gap-2">
                  {modeOptions.map((option) => (
                    <Button
                      key={option.value}
                      variant={theme.mode === option.value ? "default" : "outline"}
                      size="sm"
                      onClick={() => { setMode(option.value); setOpen(false); }}
                      className="gap-1.5"
                    >
                      {option.icon}
                      {option.label}
                    </Button>
                  ))}
                </div>
                {user ? (
                  <div className="flex flex-col gap-4">
                    <Link
                      to="/my-reservations"
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <CalendarCheck className="h-4 w-4" />
                      내 예약
                    </Link>
                    <button
                      onClick={() => { handleSignOut(); setOpen(false); }}
                      className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <LogOut className="h-4 w-4" />
                      로그아웃
                    </button>
                  </div>
                ) : (
                  <Link
                    to="/auth"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <LogIn className="h-4 w-4" />
                    로그인
                  </Link>
                )}
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </nav>
    </header>
  );
};

export default Navbar;
