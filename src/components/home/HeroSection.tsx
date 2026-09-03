import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import logoHno from "@/assets/logo-hno.png";

const HeroSection = () => {
  return (
    <section className="relative flex min-h-[85vh] items-center justify-center overflow-hidden">
      {/* Subtle texture overlay */}
      <div
        data-theme-overlay
        className="absolute inset-0 bg-gradient-to-b from-secondary/40 via-background to-background"
      />

      <div className="container relative z-10 mx-auto px-4 text-center md:px-8">
        {/* 3D Logo */}
        <motion.div
          initial={{ opacity: 0, scale: 0.7, rotateY: -30 }}
          animate={{ opacity: 1, scale: 1, rotateY: 0 }}
          transition={{ duration: 1, ease: "easeOut" }}
          className="mx-auto mb-8 w-32 md:w-44 lg:w-52"
          style={{ perspective: 800 }}
        >
          <motion.img
            src={logoHno}
            alt="H&O Since 1992 로고"
            className="w-full drop-shadow-[0_8px_24px_rgba(180,40,40,0.35)]"
            whileHover={{ rotateY: 15, rotateX: -8, scale: 1.08 }}
            transition={{ type: "spring", stiffness: 200, damping: 15 }}
            style={{ transformStyle: "preserve-3d" }}
          />
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-sm font-medium uppercase tracking-[0.3em] text-muted-foreground"
        >
          Arts & Crafts Studio
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.15 }}
          className="mt-6 font-serif text-4xl font-light leading-tight tracking-tight md:text-6xl lg:text-7xl"
        >
          손끝으로 빚어낸
          <br />
          <span className="font-normal">예술의 온기</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.35 }}
          className="mx-auto mt-6 max-w-lg text-base leading-relaxed text-muted-foreground md:text-lg"
        >
          연 스튜디오에서 만나는 따뜻한 공예와 아름다운 창작의 세계
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.5 }}
          className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center"
        >
          <Button asChild size="lg" className="group px-8">
            <Link to="/gallery">
              갤러리 둘러보기
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="px-8">
            <Link to="/studio">스튜디오 소개</Link>
          </Button>
        </motion.div>
      </div>
    </section>
  );
};

export default HeroSection;
