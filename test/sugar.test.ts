import assert from "node:assert/strict";
import test from "node:test";
import { atServing, claim, cubes, perServing } from "../lib/sugar.ts";

const p = { sugarPer100: 4.6, unit: "g" as const, serving: 30 as number | null, package: 360 as number | null };

test("1회 분량으로 맞춘다", () => {
  assert.deepEqual(perServing(p), { g: 1.4, amount: 30, unit: "g", known: true });
  assert.deepEqual(perServing({ ...p, serving: null }), { g: 4.6, amount: 100, unit: "g", known: false });
  // 작은 봉지는 1회 참고량이 없어도 한 봉이 1회
  assert.equal(perServing({ ...p, serving: null, package: 40 }).amount, 40);
});

test("각설탕 3g, 반 조각 단위, 조금이라도 있으면 0이 아니다", () => {
  assert.equal(cubes(0), 0);
  assert.equal(cubes(0.3), 0.5);
  assert.equal(cubes(9), 3);
  assert.equal(cubes(10), 3.5);
});

test("AI 문장에서 당류만 읽는다", () => {
  assert.deepEqual(claim("1봉(40g)에 160kcal, 단백질 10g, 당류 약 2g이라"), { sugar: 2, per: 40, unit: "g" });
  assert.deepEqual(claim("100g당 당류가 3.3g으로 표기"), { sugar: 3.3, per: 100, unit: "g" });
  assert.deepEqual(claim("190mL에 65kcal, 당류 0.6g, 단백질 6g"), { sugar: 0.6, per: 190, unit: "ml" });
  assert.deepEqual(claim("**당 1g** 수준"), { sugar: 1, per: null, unit: null });
  assert.equal(claim("단백질 12g, 식이섬유 1.9g"), null);
  assert.equal(claim("당일 배송 300g"), null);
});

test("AI가 말한 기준을 1회 분량으로 바꾼다", () => {
  assert.equal(atServing({ sugar: 2, per: 40, unit: "g" }, 30, "g"), 1.5);
  assert.equal(atServing({ sugar: 2, per: null, unit: null }, 30, "g"), null);
  assert.equal(atServing({ sugar: 2, per: 190, unit: "ml" }, 30, "g"), null);
});
