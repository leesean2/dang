import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { exact, index, says, tally, quote } from "../lib/match.ts";
import type { Catalog } from "../lib/types.ts";

const c: Catalog = JSON.parse(readFileSync("data/products.json", "utf8"));
const ix = index(c);

test("자료가 맞는다", () => {
  const ids = c.families.flatMap((f) => [f.id, ...f.products.map((p) => p.code)]);
  assert.equal(new Set(ids).size, ids.length);
  const aliases = ix.map(([a]) => a);
  assert.equal(new Set(aliases).size, aliases.length);
  assert.ok(c.families.flatMap((f) => f.products).length >= 30);
  for (const f of c.families) {
    assert.ok(c.categories.some((x) => x.id === f.category));
    for (const p of f.products) assert.ok(p.sugarPer100 >= 0 && p.sugarPer100 <= 100);
  }
});

test("추천 이름은 정확히 같을 때만 잇는다", () => {
  assert.equal(exact(ix, "제로핵 프로틴그래놀라 (곡물맛)"), "P101-106000100-007746");
  assert.equal(exact(ix, "켈로그 프로틴 그래놀라"), "kellogg-protein");
  assert.equal(exact(ix, "포스트 그래놀라"), null);
});

test("당류 문장을 바로 위 제품에만 붙인다", () => {
  const got = says(ix, [
    "### 1. 닥터유 단백질칩",
    "- 단백질 12g",
    "- 당류 5g (30g 기준)",
    "### 2. 모르는 과자",
    "- 당류 9g",
    "| 베노프 핑거팝 | 당류 1g |",
    "| 다른 것 | 당류 7g |",
  ].join("\n"));
  assert.deepEqual(got.map((s) => [s.target, s.sugar]), [["dryou-chip", 5], ["fingerpop", 1]]);
});

test("실제 답에서 잘못 붙던 줄", () => {
  const under = (line: string) => says(ix, `### 켈로그 저당 그래놀라\n${line}`).map((s) => s.sugar);
  assert.deepEqual(under("- 파리바게뜨 저당 그래놀라 — 1봉(30g)당 당류 1g이라 간편해요."), []);
  assert.deepEqual(under("- 100g당 당류 4.6g"), [4.6]);
  assert.deepEqual(under("영양성분 (190ml 기준): 당류 1.8g"), [1.8]);
  assert.deepEqual(says(ix, "매일두유 99.9는 당류가 0g이라는 뜻은 아니에요."), []);
  assert.deepEqual(says(ix, "켈로그 프로틴 그래놀라 다크초코볼 : 100g 당 17g의 단백질"), []);
  assert.deepEqual(says(ix, "켈로그 프로틴 그래놀라 1회 제공량(약 50g)당 약 10g~17g의 단백질"), []);
});

test("굵은 글씨 부정문, 둘 중 하나, 다른 제품의 값", () => {
  assert.deepEqual(says(ix, "매일두유 99.9는 **당류 0g** 을 뜻하는 건 아니에요."), []);
  assert.deepEqual(says(ix, "전두유 무가당 또는 연세두유 무가당 국산약콩. 당류는 0.6g입니다."), []);
  assert.deepEqual(says(ix, "### 매일두유 99.9\n- 칼로리를 가볍게: 한미 무가당, 당류 0.7g"), []);
});

test("질문의 추천은 AI 수로 세고, 같은 제품의 다른 이름은 합친다", () => {
  const rows = tally([
    { name: "가 두유", m: "a", target: null },
    { name: "가두유", m: "b", target: null },
    { name: "가두유", m: "b", target: null },
    { name: "나", m: "a", target: "x" },
  ]);
  assert.deepEqual(rows.map((r) => [r.name, r.ais]), [["가 두유", 2], ["나", 1]]);
});

test("AI 문장에서 링크와 출처 번호를 지우고, 자른 곳은 표시한다", () => {
  assert.equal(quote("- **당류 4.6g** 이에요. ([kellogg.co.kr](https://www.kellogg.co.kr/a?b=1))[10]"), "당류 4.6g 이에요.");
  assert.equal(quote("당류 1g ([oriongroup.co.kr](https://www.oriongroup.co.kr/board"), "당류 1g");
  assert.equal(quote("가".repeat(130)), "가".repeat(119) + "…");
});
