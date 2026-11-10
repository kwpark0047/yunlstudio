import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { X } from "lucide-react";

type Announcement = {
  id: string;
  message: string;
  link_url: string | null;
  background_color: string;
  text_color: string;
};

const DISMISS_KEY = "ho_announcement_dismissed_ids";

const AnnouncementBanner = () => {
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(DISMISS_KEY);
      if (raw) setDismissedIds(JSON.parse(raw));
    } catch {
      // ignore
    }
  }, []);

  const { data } = useQuery({
    queryKey: ["public-announcements"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("posts")
        .select("id,title")
        .eq("is_notice", true)
        .order("created_at", { ascending: false })
        .limit(5);
      if (error) throw error;
      return (data ?? []).map<Announcement>((p) => ({
        id: p.id,
        message: p.title,
        link_url: `/board/${p.id}`,
        background_color: "hsl(var(--primary))",
        text_color: "hsl(var(--primary-foreground))",
      }));
    },
    staleTime: 60_000,
  });

  const items = (data ?? []).filter((a) => !dismissedIds.includes(a.id));
  if (items.length === 0) return null;

  const dismissAll = () => {
    const ids = items.map((i) => i.id);
    const next = Array.from(new Set([...dismissedIds, ...ids]));
    setDismissedIds(next);
    try {
      sessionStorage.setItem(DISMISS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  // Use the first announcement's color as banner background
  const first = items[0];
  const duration = `${Math.max(20, items.length * 18)}s`;

  return (
    <div
      role="region"
      aria-label="공지 배너"
      className="relative overflow-hidden border-b"
      style={{ background: first.background_color, color: first.text_color }}
    >
      <div className="flex items-center">
        <div
          className="flex min-w-full shrink-0 animate-marquee whitespace-nowrap py-2"
          style={{ ["--marquee-duration" as never]: duration }}
        >
          {/* duplicate items for seamless loop */}
          {[0, 1].map((dup) => (
            <div key={dup} className="flex shrink-0 items-center gap-12 pr-12">
              {items.map((a) => {
                const content = (
                  <span className="inline-flex items-center gap-2 text-sm font-medium tracking-wide">
                    <span aria-hidden className="inline-block h-1.5 w-1.5 rounded-full bg-current opacity-70" />
                    {a.message}
                  </span>
                );
                return a.link_url ? (
                  <a
                    key={`${dup}-${a.id}`}
                    href={a.link_url}
                    target={a.link_url.startsWith("http") ? "_blank" : undefined}
                    rel="noopener noreferrer"
                    className="hover:underline"
                  >
                    {content}
                  </a>
                ) : (
                  <span key={`${dup}-${a.id}`}>{content}</span>
                );
              })}
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={dismissAll}
          aria-label="공지 배너 닫기"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 transition-opacity hover:opacity-70"
          style={{ color: first.text_color }}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

export default AnnouncementBanner;