import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import FamilyView from "../../../components/FamilyView.tsx";
import { catalog, category, family, flavors, shareImage } from "../../../lib/data.ts";

type Props = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => catalog.families.map((f) => ({ id: f.id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const f = family((await params).id);
  if (!f) return {};
  const c = category(f.category);
  const list = flavors(f);
  const lo = list[0].g, hi = list.at(-1)!.g;
  return {
    title: `${f.name} 당류`,
    description: `${f.name} ${c.serving}${c.unit}당 당류 ${lo === hi ? `${lo}g` : `${lo}g에서 ${hi}g`}. AI가 말한 값과 공식 자료를 함께 봅니다.`,
    openGraph: shareImage(f.id),
    alternates: { canonical: `/p/${f.id}` },
  };
}

export default async function Page({ params }: Props) {
  const f = family((await params).id);
  if (!f) notFound();
  return (
    <>
      <p className="crumb"><Link href={`/c/${f.category}`}>{category(f.category).name}</Link></p>
      <h1>{f.name}, 각설탕 몇&nbsp;조각?</h1>
      <FamilyView f={f} />
    </>
  );
}
