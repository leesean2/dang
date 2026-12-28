import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Mini from "../../../components/Mini.tsx";
import { answers, catalog, flavors, picked, questions, questionUrl, recommenders, shareImage } from "../../../lib/data.ts";

type Props = { params: Promise<{ category: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => catalog.categories.map((c) => ({ category: c.id }));
const find = async (p: Props["params"]) => { const { category } = await p; return catalog.categories.find((c) => c.id === category); };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await find(params);
  if (!c) return {};
  return { title: `${c.name} 당류`, description: `${c.name}의 ${c.serving}${c.unit}당 당류를 공식 자료로 봅니다. AI가 추천한 제품과 추천하지 않은 제품을 함께 보여 줍니다.`, openGraph: shareImage(c.id), alternates: { canonical: `/c/${c.id}` } };
}

export default async function Page({ params }: Props) {
  const c = await find(params);
  if (!c) notFound();
  const list = catalog.families.filter((f) => f.category === c.id)
    .map((f) => ({ f, list: flavors(f), n: recommenders(f) }))
    .sort((a, b) => b.n - a.n);
  return (
    <>
      <h1>{c.name}, {c.serving}{c.unit}에 당류 몇 g?</h1>
      {answers.weeks[0] && <p className="meta">AI 추천 수는 {answers.weeks[0]} 주 측정입니다. 흰 각설탕은 가장 덜 단 맛, 빈 칸은 가장 단 맛까지 늘어나는 양입니다.</p>}
      <ul className="rows">
        {list.map(({ f, list, n }) => (
          <li key={f.id}>
            <Link href={`/p/${f.id}`}>{f.name}</Link>
            <span>{list[0].g === list.at(-1)!.g ? `${list[0].g}g` : `${list[0].g}g에서 ${list.at(-1)!.g}g`}{n > 0 ? `, AI ${n}곳 추천` : !picked(f) && ", AI 추천에 없던 제품"}</span>
            <Mini lo={list[0].g} hi={list.at(-1)!.g} />
          </li>
        ))}
      </ul>
      <h2 className="sub">AI에게 물은 질문</h2>
      <ul className="rows">
        {questions().filter((q) => q.c.id === c.id).map((q) => (
          <li key={q.slug}><Link href={`/q/${q.slug}`}>“{q.text}” 답의 당류</Link><span><a href={questionUrl(q.slug)}>GenRank에서 답 보기</a></span></li>
        ))}
      </ul>
    </>
  );
}
