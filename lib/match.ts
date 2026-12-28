import { claim } from "./sugar.ts";
import type { Catalog } from "./types.ts";

export const norm = (s: string) => s.replace(/[\s()*!\[\]·,'"]/g, "");

/** AI가 쓰는 이름 → 제품 코드 또는 제품군 id. 긴 이름부터 본다. */
export function index(c: Catalog) {
  const list = c.families.flatMap((f) => [
    ...f.aliases.map((a) => [norm(a), f.id] as const),
    ...f.products.flatMap((p) => p.aliases.map((a) => [norm(a), p.code] as const)),
  ]);
  return list.sort((a, b) => b[0].length - a[0].length);
}
type Index = ReturnType<typeof index>;

/** 추천 이름은 공백과 괄호를 뺀 정확 일치만 잇는다. */
export const exact = (ix: Index, name: string) => ix.find(([a]) => a === norm(name))?.[1] ?? null;
const within = (ix: Index, line: string) => ix.find(([a]) => norm(line).includes(a))?.[1] ?? null;

// 제목 아래 줄은 영양 값으로 시작할 때만 제목의 제품 것으로 본다. 다른 이름이 앞에 오면 버린다.
const VALUE_LINE = /^\s*(?:[-*•]\s*)?\**(?:당|영양|100|1회|1봉|1개|한 (?:봉|그릇|팩|번)|(?:열량|칼로리)\s*[:\d]|단백)/;
// "당류 0g이라는 뜻은 아니에요"
const DENIED = /0\s*g\s*(?:을|이라는|인)?\s*(?:뜻|건|것은)[^.]*(?:아니|아닙)/;

/** 화면에 옮길 한 줄. 마크다운 기호, 링크, 출처 번호를 지운다. */
export function quote(line: string) {
  const s = line.replace(/\(?\[[^\]]*\]\([^)\s]*\)?\)?|\[\d+\]/g, "").replace(/[*#|]+/g, " ").replace(/\s+/g, " ").trim().replace(/^(?:[-•]|\d+[.)])\s*/, "");
  return s.length > 120 ? `${s.slice(0, 119)}…` : s;
}

/** 답 한 편에서 "어느 제품에 당류 몇 g"을 뽑는다. 제목 줄이 바뀌면 앞 제품과 끊는다. */
export function says(ix: Index, text: string) {
  const out: { target: string; sugar: number; per: number | null; unit: "g" | "ml" | null; line: string }[] = [];
  let target: string | null = null, age = 0;
  for (const line of text.split("\n")) {
    const table = line.trimStart().startsWith("|");
    const heading = /^\s*(#{1,6}\s|\d+[.)]\s|[-*•]?\s*\*\*[^*]+\*\*\s*:?\s*$)/.test(line);
    const found = within(ix, line);
    if (heading || found) { target = found; age = 0; } else age++;
    const c = claim(line);
    const who = found ?? (!table && age <= 4 && VALUE_LINE.test(line) ? target : null);
    // "A 또는 B. 당류 …"는 누구 값인지 알 수 없다.
    if (c && who && !DENIED.test(line.replace(/\*/g, "")) && !line.includes("또는")) out.push({ target: who, ...c, line: quote(line) });
  }
  return out;
}

/** 한 질문의 한 주 추천을 이름별로 모아, 추천한 AI가 많은 순으로 놓는다. */
export function tally(picks: { name: string; m: string; target: string | null }[]) {
  const by = new Map<string, { name: string; target: string | null; ais: Set<string> }>();
  for (const p of picks) {
    const key = p.target ?? norm(p.name);
    const row = by.get(key) ?? { name: p.name, target: p.target, ais: new Set<string>() };
    by.set(key, row);
    row.ais.add(p.m);
  }
  return [...by.values()].map((r) => ({ name: r.name, target: r.target, ais: r.ais.size }))
    .sort((a, b) => b.ais - a.ais || a.name.localeCompare(b.name, "ko"));
}
