import { Link } from "react-router-dom";

const Footer = () => {
  return (
    <footer data-section="footer" className="theme-transition border-t border-border/50 bg-secondary/30">
      <div className="container mx-auto px-4 py-12 md:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <h3 className="font-serif text-lg font-semibold tracking-wider">H&O</h3>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              예술과 공예의 아름다움을 담은 스튜디오
            </p>
          </div>
          <div>
            <h4 className="font-serif text-sm font-semibold tracking-wider">바로가기</h4>
            <ul className="mt-3 space-y-2">
              <li><Link to="/studio" className="text-sm text-muted-foreground hover:text-foreground transition-colors">스튜디오 소개</Link></li>
              <li><Link to="/gallery" className="text-sm text-muted-foreground hover:text-foreground transition-colors">갤러리</Link></li>
              <li><Link to="/board" className="text-sm text-muted-foreground hover:text-foreground transition-colors">게시판</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-serif text-sm font-semibold tracking-wider">연락처</h4>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>문의전화: 02-3285-5306</li>
              <li>yunlstudio73@gmail.com</li>
              <li>서울특별시 관악구 낙성대로 3길 17-6 하이빌</li>
              <li>
                블로그:{" "}
                <a
                  href="https://blog.naver.com/sinin_"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-foreground transition-colors underline"
                >
                  https://blog.naver.com/sinin_
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-10 border-t border-border/50 pt-6 text-center text-xs text-muted-foreground">
          © 2026 H&O. All rights reserved.
        </div>
      </div>
    </footer>
  );
};

export default Footer;
