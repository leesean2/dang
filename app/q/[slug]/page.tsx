import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Mini from "../../../components/Mini.tsx";
import { answers, asked, questions, questionUrl, shareImage } from "../../../lib/data.ts";
import { words } from "../../../lib/sugar.ts";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => questions().map((q) => ({ slug: q.slug }));
const find = async (p: Props["params"]) => { const { slug } = await p; return questions().find((q) => q.slug === slug); };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const q = await find(params);
  if (!q) return {};
  return { title: `"${q.text}" 답의 당류`, description: `"${q.text}"에 AI가 추천한 이름과 ${q.c.serving}${q.c.unit}당 당류를 공식 자료로 봅니다.`, openGraph: shareImage(q.slug), alternates: { canonical: `/q/${q.slug}` } };
}

export default async function Page({ params }: Props) {
  const q = await find(params);
  if (!q) notFound();
  const rows = asked(q.slug);
  const known = rows.filter((r) => r.g);
  return (
    <>
      <p className="crumb"><Link href={`/c/${q.c.id}`}>{q.c.name}</Link></p>
      <h1>“{q.text}”에 AI가 고른 것, 당류는?</h1>
      {rows.length === 0 ? (
        <p>이번 주에 이 질문의 답이 없습니다. <a href={questionUrl(q.slug)}>GenRank에서 지난 답 보기</a></p>
      ) : (
        <>
          <p className="meta">{answers.weeks[0]} 주 측정 · <a href={questionUrl(q.slug)}>GenRank에서 답 보기</a></p>
          <p>추천 이름 {rows.length}개 중 {known.length}개를 영양성분 자료에서 찾았습니다. 당류는 {q.c.serving}{q.c.unit} 기준입니다.</p>
          <ul className="rows">
            {known.map((r) => (
              <li key={r.target}>
                <Link href={r.href!}>{r.label}</Link>
                <span><b>{r.g!.lo === r.g!.hi ? `${r.g!.lo}g, ${words(r.g!.lo)}` : `${r.g!.lo}g에서 ${r.g!.hi}g (맛에 따라)`}</b> · AI {r.ais}곳 추천</span>
                <Mini lo={r.g!.lo} hi={r.g!.hi} />
              </li>
            ))}
          </ul>
          {rows.length > known.length && (
            <details>
              <summary>당류를 확인하지 못한 이름 {rows.length - known.length}개</summary>
              <p className="meta">자료에서 같은 제품을 찾지 못했습니다. 사기 전에 포장의 영양정보를 보세요.</p>
              <ul className="rows">
                {rows.filter((r) => !r.g).map((r) => <li key={r.name}>{r.label}<span>AI {r.ais}곳 추천</span></li>)}
              </ul>
            </details>
          )}
        </>
      )}
    </>
  );
}
