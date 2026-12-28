import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import { answers, shareImage, SITE } from "../lib/data.ts";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "당 몇 조각: AI가 저당이라던 그거, 각설탕 몇 조각?", template: "%s | 당 몇 조각" },
  description: "AI가 추천한 저당 식품의 당류를 공식 영양성분 자료로 확인해 각설탕으로 보여 줍니다.",
  openGraph: shareImage("home"),
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#f4f1ea" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      {process.env.NODE_ENV === "production" && (
        <head>
          <meta httpEquiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'" />
          <meta name="referrer" content="strict-origin-when-cross-origin" />
        </head>
      )}
      <body>
        <header><Link href="/">당 몇 조각</Link></header>
        {answers.failed && <p className="warn">{answers.failed}에 AI 답을 새로 받지 못해 지난 자료를 보여 줍니다.</p>}
        <main>{children}</main>
        <footer>
          <p>AI 답 출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a>. 각설탕 한 조각은 당류 3g으로 계산했습니다. 건강 조언이나 제품 평가가 아닙니다.</p>
        </footer>
      </body>
    </html>
  );
}
