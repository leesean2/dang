import answersJson from "../data/answers.json";
import productsJson from "../data/products.json";
import { cubes, perServing } from "./sugar.ts";
import type { Answers, Catalog, Family, Product } from "./types.ts";

export const catalog = productsJson as Catalog;
export const answers = answersJson as unknown as Answers;
export const SITE = "https://leesean2.github.io/dang";
// 페이지마다 openGraph를 새로 쓰면 앞의 값이 지워지므로 한곳에서 만든다.
export const shareImage = (name: string) => ({ images: [{ url: `${SITE}/og/${name}.png`, width: 1200, height: 630 }] });
export const questionUrl = (slug: string) => `https://www.genrank.com/ko-kr/q/${slug}`;

export const category = (id: string) => catalog.categories.find((c) => c.id === id)!;
export const family = (id: string) => catalog.families.find((f) => f.id === id);

export function flavors(f: Family) {
  const c = category(f.category);
  return f.products
    .map((p: Product) => {
      const { g } = perServing({ sugarPer100: p.sugarPer100, unit: c.unit, serving: c.serving, package: null });
      return { code: p.code, name: p.name, maker: p.maker, per100: p.sugarPer100, g, cubes: cubes(g) };
    })
    .sort((a, b) => a.per100 - b.per100);
}

const idsOf = (f: Family) => new Set([f.id, ...f.products.map((p) => p.code)]);
const latest = () => answers.weeks[0];

/** 이번 주에 이 제품군을 추천한 AI 수 */
export const recommenders = (f: Family) => {
  const ids = idsOf(f);
  return new Set((answers.picks ?? []).filter((p) => p.w === latest() && p.target && ids.has(p.target)).map((p) => p.m)).size;
};

/** 받아 둔 주 가운데 한 번이라도 AI가 추천했는지 */
export const picked = (f: Family) => {
  const ids = idsOf(f);
  return (answers.picks ?? []).some((p) => p.target && ids.has(p.target));
};

/** AI마다 가장 최근에 한 당류 말. */
export function said(f: Family) {
  const ids = idsOf(f);
  const seen = new Set<string>();
  return answers.says
    .filter((s) => ids.has(s.target))
    .sort((a, b) => b.w.localeCompare(a.w))
    .filter((s) => !seen.has(`${s.m} ${s.target}`) && !!seen.add(`${s.m} ${s.target}`));
}

/** 이번 주에 처음 나온 추천 이름 */
export function fresh(categoryId: string) {
  if (answers.weeks.length < 2) return [];
  const qs = new Set(category(categoryId).questions);
  const picks = (answers.picks ?? []).filter((p) => qs.has(p.q));
  const before = new Set(picks.filter((p) => p.w !== latest()).map((p) => p.name));
  return [...new Set(picks.filter((p) => p.w === latest() && !before.has(p.name)).map((p) => p.name))];
}

export const featured = () =>
  [...catalog.families].filter((f) => f.category === "granola").sort((a, b) => recommenders(b) - recommenders(a))[0];
