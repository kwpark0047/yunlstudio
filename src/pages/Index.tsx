import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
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
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        {layout.sections.map((key) => {
          const Component = SECTION_MAP[key];
          return Component ? <Component key={key} /> : null;
        })}
      </main>
      <Footer />
    </div>
  );
};

export default Index;
