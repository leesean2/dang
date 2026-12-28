import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { catalog, flavors, picked, recommenders, shareImage } from "../../../lib/data.ts";

type Props = { params: Promise<{ category: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => catalog.categories.map((c) => ({ category: c.id }));
const find = async (p: Props["params"]) => { const { category } = await p; return catalog.categories.find((c) => c.id === category); };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await find(params);
  if (!c) return {};
  return { title: `${c.name} 당류`, description: `AI가 추천한 ${c.name}와 추천하지 않은 제품의 ${c.serving}${c.unit}당 당류를 공식 자료로 봅니다.`, openGraph: shareImage("home"), alternates: { canonical: `/c/${c.id}` } };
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
      <ul className="rows">
        {list.map(({ f, list, n }) => (
          <li key={f.id}>
            <Link href={`/p/${f.id}`}>{f.name}</Link>
            <span>{list[0].g === list.at(-1)!.g ? `${list[0].g}g` : `${list[0].g}g에서 ${list.at(-1)!.g}g`}{n > 0 ? `, AI ${n}곳 추천` : !picked(f) && ", AI 추천에 없던 제품"}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
