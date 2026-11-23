import { Link } from "react-router-dom";

type Variant = "home" | "gallery" | "board";

const COPY: Record<Variant, { heading: string; body: string; cta: { to: string; label: string } }> = {
  home: {
    heading: "서울 관악구 도예 공방, H&O 연 스튜디오",
    body: "1992년부터 낙성대에서 흙을 빚어 온 도예 공방입니다. 직접 만든 도자기와 테라코타 작품을 전시하고, 누구나 참여할 수 있는 도예 체험 클래스를 운영합니다.",
    cta: { to: "/program", label: "도예 체험 클래스 보기" },
  },
  gallery: {
    heading: "도예 공방에서 직접 빚은 작품들",
    body: "갤러리의 도자기와 테라코타 작품은 모두 H&O 연 스튜디오 도예 공방에서 손으로 만들었습니다. 마음에 드는 작품은 구매 문의를 남겨 주세요.",
    cta: { to: "/studio", label: "공방 소개 보기" },
  },
  board: {
    heading: "도예 공방 소식",
    body: "H&O 연 스튜디오 도예 공방의 클래스 일정, 전시, 작품 판매 소식을 이곳에서 알려 드립니다. 서울 관악구 낙성대 공방 방문 전에 공지를 확인해 주세요.",
    cta: { to: "/program", label: "체험 예약하기" },
  },
};

const PotteryStudioIntro = ({ variant }: { variant: Variant }) => {
  const c = COPY[variant];
  return (
    <section aria-labelledby={`pottery-intro-${variant}`} className="border-t border-border py-16">
      <div className="container mx-auto max-w-3xl px-4 text-center md:px-8">
        <h2 id={`pottery-intro-${variant}`} className="font-serif text-2xl text-foreground md:text-3xl">
          {c.heading}
        </h2>
        <p className="mt-4 leading-relaxed text-muted-foreground">{c.body}</p>
        <Link to={c.cta.to} className="mt-6 inline-block text-sm text-primary underline-offset-4 hover:underline">
          {c.cta.label} →
        </Link>
      </div>
    </section>
  );
};

export default PotteryStudioIntro;
