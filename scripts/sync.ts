// GenRank.com API v2에서 저당 식품 질문의 답을 받아, 추천 이름과 당류 문장만 data/answers.json에 저장한다.
import { readFile, rename, writeFile } from "node:fs/promises";
import { calls, get, NotFound } from "../lib/genrank.ts";
import { exact, index, says } from "../lib/match.ts";
import type { Answers, Catalog, Pick, Say } from "../lib/types.ts";

const WEEKS = 4;
const FILE = "data/answers.json";
const save = async (d: Answers) => { await writeFile(`${FILE}.tmp`, JSON.stringify(d)); await rename(`${FILE}.tmp`, FILE); };

// 받지 못하면 지난 자료는 두고 실패한 날만 적어 화면에서 알린다.
process.on("uncaughtException", async (e) => {
  console.error(e);
  try { await save({ ...JSON.parse(await readFile(FILE, "utf8")), failed: new Date().toISOString().slice(0, 10) }); }
  finally { process.exit(1); }
});

type Result = {
  question: { text: string };
  responses: { model_id: string; response_text: string | null; entities: { name: string; role: string }[] | null }[];
};

const catalog: Catalog = JSON.parse(await readFile("data/products.json", "utf8"));
const ix = index(catalog);
const slugs = catalog.categories.flatMap((c) => c.questions);
const { runs } = await get<{ runs: { week_start: string; status: string }[] }>("/runs", { weeks: String(WEEKS + 2) });
const weeks = [...new Set(runs.filter((r) => r.status === "completed").map((r) => r.week_start))].sort().reverse().slice(0, WEEKS);
if (!weeks.length) throw new Error("완료된 측정 주가 없습니다.");
const { models } = await get<{ models: { model_id: string; name: string }[] }>("/models");
const active = Object.fromEntries(models.map((m) => [m.model_id, m.name]));

const questions = new Map<string, { slug: string; text: string }>();
const picks: Pick[] = [];
const said: Say[] = [];
for (const w of weeks) for (const q of slugs) {
  let r: Result;
  try { r = await get<Result>(`/questions/${encodeURIComponent(q)}/results`, { week: w }, true); }
  catch (e) { if (e instanceof NotFound) continue; throw e; } // 그 주에 재지 않은 질문
  questions.set(q, { slug: q, text: r.question.text });
  for (const x of r.responses) {
    const m = x.model_id;
    if (!active[m] || !x.response_text) continue;
    for (const e of x.entities ?? []) if (e.role === "answer") picks.push({ q, w, m, name: e.name, target: exact(ix, e.name) });
    for (const s of says(ix, x.response_text)) said.push({ q, w, m, ...s });
  }
}
if (!picks.some((p) => p.w === weeks[0])) throw new Error("이번 주 답이 없어 지난 자료를 그대로 둡니다.");

await save({ at: new Date().toISOString().slice(0, 10), weeks, models: active, questions: [...questions.values()], picks, says: said });
console.log(`질문 ${questions.size}개, 추천 ${picks.length}건(자료 연결 ${picks.filter((p) => p.target).length}), 당류 문장 ${said.length}건 (호출 ${calls}건)`);
