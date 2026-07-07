import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { Helmet } from "react-helmet-async";
import { Palette, Package, DollarSign, GraduationCap } from "lucide-react";
import InquiryForm from "@/components/program/InquiryForm";
import SessionBooking from "@/components/program/SessionBooking";
import terracottaClass from "@/assets/terracotta-class.jpg";
import terracottaArtworks from "@/assets/terracotta-artworks.jpg";

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.5, ease: "easeOut" as const },
  }),
};

const supplies = [
  "팔토시",
  "앞치마",
  "만들고 싶은 작품 스케치",
];

const instructorMaterials = [
  "테라코타용 흙",
  "조각도 및 조소 도구",
  "개인 받침대",
  "참고 작품 샘플",
  "분무기",
  "물감",
  "부자재",
];

const pricing = [
  { size: "대형", price: "문의" },
  { size: "중형", price: "문의" },
  { size: "소형", price: "문의" },
];

const Program = () => {
  const { data: artworks = [] } = useQuery({
    queryKey: ["gallery-artworks-rolling"],
    queryFn: async () => {
      const { data } = await supabase
        .from("gallery_artworks")
        .select("id, title, image_url")
        .order("sort_order", { ascending: true });
      return data ?? [];
    },
  });

  const rollingImages = artworks.length > 0
    ? artworks
    : [
        { id: "1", title: "테라코타 체험 클래스", image_url: terracottaClass },
        { id: "2", title: "테라코타 작품들", image_url: terracottaArtworks },
      ];
  return (
    <div className="min-h-screen bg-background">
      <Helmet>
        <title>테라코타 체험 클래스 — H&O 연 스튜디오</title>
        <meta name="description" content="연 아트 스튜디오에서 진행하는 테라코타 체험 클래스 안내와 예약 문의. 흙을 빚어 나만의 작품을 만들어 보세요." />
        <link rel="canonical" href="https://yunlstudio.lovable.app/program" />
        <meta property="og:url" content="https://yunlstudio.lovable.app/program" />
        <meta property="og:title" content="테라코타 체험 클래스 — H&O 연 스튜디오" />
      </Helmet>
      <Navbar />

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-primary/10 to-background py-20 md:py-28">
        <div className="container mx-auto px-4 text-center md:px-8">
          <motion.span
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="mb-4 inline-block text-5xl"
          >
            🎨
          </motion.span>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.5 }}
            className="font-serif text-3xl font-semibold tracking-tight text-foreground md:text-5xl"
          >
            테라코타 체험 클래스
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.5 }}
            className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg"
          >
            연 아트 스튜디오에서 나만의 테라코타 작품을 만드는 특별한 시간을 준비했습니다.
          </motion.p>
        </div>
      </section>

      {/* Description */}
      <section className="container mx-auto px-4 py-16 md:px-8 md:py-24">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-60px" }}
          className="mx-auto max-w-2xl space-y-6 text-center"
        >
          {[
            "주어진 도구를 활용해 직접 흙을 다듬고 형태를 만들며, 세상에 하나뿐인 나만의 테라코타 작품을 완성합니다.",
            "작품은 완전히 마르기 전에 속을 파내어 형태를 결정해야 하므로 집중해서 빠르게 작업하는 과정이 중요합니다.",
            "너무 얇지도, 두껍지도 않게 균형을 맞춰야 가마에서 약 6시간 동안 안전하게 구워집니다.",
            "원하시면 색을 입혀 표현할 수도 있고, 자연스러운 흙 질감을 그대로 살려 구울 수도 있습니다.",
          ].map((text, i) => (
            <motion.p
              key={i}
              custom={i}
              variants={fadeUp}
              className="text-base leading-relaxed text-muted-foreground md:text-lg"
            >
              {text}
            </motion.p>
          ))}
          <motion.p
            custom={4}
            variants={fadeUp}
            className="pt-4 text-lg font-medium text-foreground md:text-xl"
          >
            즐겁고 편안한 분위기에서 창작의 시간을 함께해요 😊
          </motion.p>
        </motion.div>
      </section>

      {/* Image Gallery - Rolling */}
      <section className="bg-muted/40 py-16 md:py-24 overflow-hidden">
        <div className="container mx-auto px-4 md:px-8">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-12 text-center font-serif text-2xl font-semibold text-foreground md:text-3xl"
          >
            클래스 모습
          </motion.h2>
        </div>
        <div className="relative w-full">
          <div className="absolute left-0 top-0 z-10 h-full w-16 bg-gradient-to-r from-muted/40 to-transparent md:w-24" />
          <div className="absolute right-0 top-0 z-10 h-full w-16 bg-gradient-to-l from-muted/40 to-transparent md:w-24" />
          <motion.div
            className="flex gap-6"
            animate={{ x: [0, -(rollingImages.length * 320)] }}
            transition={{
              x: {
                repeat: Infinity,
                repeatType: "loop",
                duration: rollingImages.length * 4,
                ease: "linear",
              },
            }}
          >
            {[...rollingImages, ...rollingImages, ...rollingImages].map((img, i) => (
              <div
                key={`${img.id}-${i}`}
                className="w-[280px] shrink-0 overflow-hidden rounded-xl border border-border/60 shadow-lg md:w-[360px]"
              >
                <img
                  src={img.image_url}
                  alt={img.title}
                  className="aspect-[4/3] w-full object-cover"
                  loading="lazy"
                />
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Description */}
      <section className="container mx-auto px-4 py-16 md:px-8 md:py-24">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-60px" }}
          className="mx-auto max-w-2xl space-y-6 text-center"
        >
          {[
            "주어진 도구를 활용해 직접 흙을 다듬고 형태를 만들며, 세상에 하나뿐인 나만의 테라코타 작품을 완성합니다.",
            "작품은 완전히 마르기 전에 속을 파내어 형태를 결정해야 하므로 집중해서 빠르게 작업하는 과정이 중요합니다.",
            "너무 얇지도, 두껍지도 않게 균형을 맞춰야 가마에서 약 6시간 동안 안전하게 구워집니다.",
            "원하시면 색을 입혀 표현할 수도 있고, 자연스러운 흙 질감을 그대로 살려 구울 수도 있습니다.",
          ].map((text, i) => (
            <motion.p
              key={i}
              custom={i}
              variants={fadeUp}
              className="text-base leading-relaxed text-muted-foreground md:text-lg"
            >
              {text}
            </motion.p>
          ))}
          <motion.p
            custom={4}
            variants={fadeUp}
            className="pt-4 text-lg font-medium text-foreground md:text-xl"
          >
            즐겁고 편안한 분위기에서 창작의 시간을 함께해요 😊
          </motion.p>
        </motion.div>
      </section>

      {/* Info Cards Grid */}
      <section className="bg-muted/40 py-16 md:py-24">
        <div className="container mx-auto grid gap-8 px-4 md:grid-cols-2 md:px-8 lg:grid-cols-3">
          {/* Supplies */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            custom={0}
            variants={fadeUp}
            className="rounded-xl border border-border/60 bg-background p-8 shadow-sm"
          >
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <Package className="h-5 w-5 text-primary" />
              </div>
              <h3 className="font-serif text-xl font-semibold text-foreground">준비물</h3>
            </div>
            <ul className="space-y-3">
              {supplies.map((item) => (
                <li key={item} className="flex items-start gap-2 text-muted-foreground">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary/60" />
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-6 space-y-2 rounded-lg bg-muted/60 p-4 text-sm text-muted-foreground">
              <p>👉 기타 재료는 모두 스튜디오에서 준비합니다</p>
              <p>👉 재료는 함께 사이좋게 나누어 사용합니다</p>
            </div>
          </motion.div>

          {/* Pricing */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            custom={1}
            variants={fadeUp}
            className="rounded-xl border border-border/60 bg-background p-8 shadow-sm"
          >
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <DollarSign className="h-5 w-5 text-primary" />
              </div>
              <h3 className="font-serif text-xl font-semibold text-foreground">재료비</h3>
            </div>
            <p className="mb-4 text-sm text-muted-foreground">작품 크기에 따라 선택</p>
            <div className="space-y-3">
              {pricing.map((item) => (
                <div
                  key={item.size}
                  className="flex items-center justify-between rounded-lg border border-border/40 px-4 py-3"
                >
                  <span className="font-medium text-foreground">{item.size}</span>
                  <span className="text-muted-foreground">{item.price}</span>
                </div>
              ))}
            </div>
            <div className="mt-6 space-y-1.5 text-xs text-muted-foreground">
              <p>※ 흙 가격 변동에 따라 비용이 달라질 수 있습니다</p>
              <p>※ 1인 1작품 이상 신청 가능합니다</p>
            </div>
          </motion.div>

          {/* Instructor Materials */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            custom={2}
            variants={fadeUp}
            className="rounded-xl border border-border/60 bg-background p-8 shadow-sm md:col-span-2 lg:col-span-1"
          >
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <GraduationCap className="h-5 w-5 text-primary" />
              </div>
              <h3 className="font-serif text-xl font-semibold text-foreground">강사 준비 재료</h3>
            </div>
            <ul className="grid grid-cols-2 gap-2">
              {instructorMaterials.map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary/60" />
                  {item}
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 md:py-28">
        <div className="container mx-auto flex flex-col items-center gap-6 px-4 text-center md:px-8">
          <Palette className="h-10 w-10 text-primary" />
          <h2 className="font-serif text-2xl font-semibold text-foreground md:text-3xl">
            지금 바로 체험을 신청하세요
          </h2>
          <p className="max-w-md text-muted-foreground">
            원하는 날짜와 시간을 선택하고 바로 예약하세요. 잔여 자리가 실시간으로 표시됩니다.
          </p>
          <div className="w-full">
            <SessionBooking />
          </div>
          <div className="pt-4">
            <InquiryForm />
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Program;
