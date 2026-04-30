import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Image, Newspaper, MessageSquare, Users, CalendarCheck, Mail } from "lucide-react";

const AdminDashboard = () => {
  const { data: stats } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: async () => {
      const [artworks, posts, comments, roles, reservations, inquiries] = await Promise.all([
        supabase.from("gallery_artworks").select("*", { count: "exact", head: true }),
        supabase.from("posts").select("*", { count: "exact", head: true }),
        supabase.from("comments").select("*", { count: "exact", head: true }),
        supabase.from("user_roles").select("*", { count: "exact", head: true }),
        supabase.from("reservations").select("*", { count: "exact", head: true }),
        supabase.from("inquiries").select("*", { count: "exact", head: true }),
      ]);
      return {
        artworks: artworks.count ?? 0,
        posts: posts.count ?? 0,
        comments: comments.count ?? 0,
        users: roles.count ?? 0,
        reservations: reservations.count ?? 0,
        inquiries: inquiries.count ?? 0,
      };
    },
  });

  const cards = [
    { label: "갤러리 작품", value: stats?.artworks ?? 0, icon: Image },
    { label: "게시글", value: stats?.posts ?? 0, icon: Newspaper },
    { label: "댓글", value: stats?.comments ?? 0, icon: MessageSquare },
    { label: "사용자", value: stats?.users ?? 0, icon: Users },
    { label: "예약", value: stats?.reservations ?? 0, icon: CalendarCheck },
    { label: "문의", value: stats?.inquiries ?? 0, icon: Mail },
  ];

  return (
    <div>
      <h1 className="font-serif text-2xl font-light">대시보드</h1>
      <p className="mt-1 text-sm text-muted-foreground">연 스튜디오 관리 현황</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <Card key={card.label}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {card.label}
              </CardTitle>
              <card.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-light">{card.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default AdminDashboard;
