import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import AnnouncementBanner from "@/components/layout/AnnouncementBanner";
import { Helmet } from "react-helmet-async";
import HeroSection from "@/components/home/HeroSection";
import StudioPreview from "@/components/home/StudioPreview";
import GalleryPreview from "@/components/home/GalleryPreview";
import RecentPosts from "@/components/home/RecentPosts";
import { useTheme } from "@/hooks/useTheme";

const SECTION_MAP: Record<string, React.FC> = {
  hero: HeroSection,
  gallery_preview: GalleryPreview,
  studio_preview: StudioPreview,
  recent_posts: RecentPosts,
};

const Index = () => {
  const { layout } = useTheme();

  return (
    <div className="theme-transition flex min-h-screen flex-col">
      <Helmet>
        <title>H&O 연 스튜디오 — 손으로 빚은 공예와 갤러리</title>
        <meta name="description" content="1992년부터 이어온 서울의 공예 스튜디오. 핸드메이드 도예와 테라코타 갤러리, 체험 클래스를 소개합니다." />
        <link rel="canonical" href="https://yunlstudio.lovable.app/" />
        <meta property="og:url" content="https://yunlstudio.lovable.app/" />
      </Helmet>
      <AnnouncementBanner />
      <Navbar />
      <main className="min-w-0 flex-1 overflow-x-clip">
        {layout.sections.map((key) => {
          const Component = SECTION_MAP[key];
          return Component ? (
            <div key={key} data-section={key} className="theme-transition">
              <Component />
            </div>
          ) : null;
        })}

      </main>
      <Footer />
    </div>
  );
};

export default Index;
