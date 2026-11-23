import {
  LayoutDashboard,
  FileText,
  Image,
  Newspaper,
  Users,
  Home,
  Palette,
  BookOpen,
  CalendarCheck,
  Megaphone,
  Activity,
  CalendarPlus,
  Bot,
} from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { useAuth } from "@/hooks/useAuth";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

const menuItems = [
  { title: "대시보드", url: "/admin", icon: LayoutDashboard },
  { title: "테마 설정", url: "/admin/theme", icon: Palette },
  { title: "디자인 스토리북", url: "/admin/storybook", icon: BookOpen },
  { title: "스튜디오 편집", url: "/admin/studio", icon: FileText },
  { title: "갤러리 관리", url: "/admin/gallery", icon: Image },
  { title: "게시판 관리", url: "/admin/posts", icon: Newspaper },
  { title: "프로그램 세션", url: "/admin/sessions", icon: CalendarPlus },
  { title: "예약/문의 관리", url: "/admin/reservations", icon: CalendarCheck },
];

const adminOnlyItems = [
  { title: "역할 관리", url: "/admin/roles", icon: Users },
  { title: "Edge 함수 로그", url: "/admin/edge-logs", icon: Activity },
  { title: "MCP 툴 이력", url: "/admin/mcp-logs", icon: Bot },
];

export function AdminSidebar() {
  const { isAdmin } = useAuth();

  return (
    <Sidebar collapsible="icon">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="font-serif text-xs tracking-wider">
            연 스튜디오
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <NavLink
                    to="/"
                    className="hover:bg-muted/50"
                    activeClassName=""
                  >
                    <Home className="h-4 w-4" />
                    <span>사이트로 이동</span>
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>관리</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      end={item.url === "/admin"}
                      className="hover:bg-muted/50"
                      activeClassName="bg-muted text-primary font-medium"
                    >
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {isAdmin && (
          <SidebarGroup>
            <SidebarGroupLabel>관리자 전용</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {adminOnlyItems.map((item) => (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild>
                      <NavLink
                        to={item.url}
                        className="hover:bg-muted/50"
                        activeClassName="bg-muted text-primary font-medium"
                      >
                        <item.icon className="h-4 w-4" />
                        <span>{item.title}</span>
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
    </Sidebar>
  );
}
