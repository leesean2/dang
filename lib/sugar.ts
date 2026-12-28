export type Unit = "g" | "ml";
export type Amounts = { sugarPer100: number; unit: Unit; serving: number | null; package: number | null };

export const CUBE_G = 3;

/** 1회 섭취참고량. 없으면 100 이하의 낱개 포장을 1회로, 그마저 없으면 100 기준(known=false). */
export function perServing(p: Amounts) {
  const amount = p.serving ?? (p.package && p.package <= 100 ? p.package : 100);
  const known = p.serving != null || amount !== 100;
  return { g: Math.round((p.sugarPer100 * amount) / 10) / 10, amount, unit: p.unit, known };
}

/** 반 조각 단위. 당이 조금이라도 있으면 0조각으로 보이지 않는다. */
export const cubes = (g: number) => (g <= 0 ? 0 : Math.max(0.5, Math.round((g / CUBE_G) * 2) / 2));

// "100g 당 17g"처럼 기준량 뒤의 "당"은 당류가 아니다.
const SUGAR = /(?:당류|(?<![가-힣]|[\d)g]\s?|[lL]\s?)당(?:\s*함량)?)(?:가|이|은|는)?[\s:*]*(?:약\s*)?(\d+(?:\.\d+)?)\s*g/;
const BASIS = /(\d+(?:\.\d+)?)\s*(g|m[lL])\s*(?=\)|당(?!류)|기준|에)/g;

export const words = (g: number, n = cubes(g)) => (g <= 0 ? "각설탕 없음" : g < CUBE_G / 2 ? "각설탕 반 조각도 안 됨" : `각설탕 ${n}조각`);

/** AI 답 한 줄에서 당류 g과, 그 앞에 적힌 기준량을 읽는다. */
export function claim(line: string): { sugar: number; per: number | null; unit: Unit | null } | null {
  const m = SUGAR.exec(line);
  if (!m) return null;
  const basis = [...line.slice(0, m.index + 1).matchAll(BASIS)].at(-1);
  return { sugar: Number(m[1]), per: basis ? Number(basis[1]) : null, unit: basis ? (basis[2].toLowerCase() as Unit) : null };
}

/** AI가 말한 기준량의 당류를 1회 분량으로 바꾼다. 기준이 없거나 단위가 다르면 null. */
export const atServing = (s: { sugar: number; per: number | null; unit: Unit | null }, serving: number, unit: Unit) =>
  s.per && s.unit === unit ? Math.round((s.sugar * serving * 10) / s.per) / 10 : null;
