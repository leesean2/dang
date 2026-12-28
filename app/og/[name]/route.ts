// 공유 그림. GitHub Pages는 확장자로 형식을 정하므로 .png 이름의 파일로 만든다.
import { catalog, category, family, flavors, questions } from "../../../lib/data.ts";
import { og } from "../../../lib/og.tsx";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => ["home", ...catalog.categories.map((c) => c.id), ...questions().map((q) => q.slug), ...catalog.families.map((f) => f.id)].map((n) => ({ name: `${n}.png` }));

export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const name = (await params).name.replace(/\.png$/, "");
  const cat = catalog.categories.find((x) => x.id === name);
  if (cat) return og(`${cat.name}, ${cat.serving}${cat.unit}에 당류 몇 g?`, "당 몇 조각", 5);
  const q = questions().find((x) => x.slug === name);
  if (q) return og(`“${q.text}”`, "AI가 고른 것, 당류는 각설탕 몇 조각?", 5);
  const f = family(name);
  if (!f) return og("AI가 저당이라던 그거, 각설탕 몇 조각?", "당 몇 조각", 5);
  const c = category(f.category);
  const top = flavors(f).at(-1)!;
  return og(f.name, `${top.name}: ${c.serving}${c.unit}에 당류 ${top.g}g`, top.cubes);
}
