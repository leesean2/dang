import { answers, category, catalog, flavors, picked, questionUrl, recommenders, said } from "../lib/data.ts";
import { atServing } from "../lib/sugar.ts";
import type { Family } from "../lib/types.ts";
import Viewer from "./Viewer.tsx";

export default function FamilyView({ f }: { f: Family }) {
  const c = category(f.category);
  const list = flavors(f);
  const talk = said(f);
  const n = recommenders(f);
  const nameOf = (target: string) => list.find((x) => x.code === target)?.name;
  return (
    <>
      <Viewer key={f.id} flavors={list} serving={c.serving} unit={c.unit} first={list.at(-1)!.code} />
      <section>
        <h2>AI가 말한 당류</h2>
        {answers.weeks[0] && <p className="meta">{answers.weeks[0]} 주 측정{n > 0 && `, 이 이름을 추천한 AI ${n}곳`}</p>}
        {talk.length === 0 ? (
          <p>{!picked(f) ? "최근 AI 추천에 없던 제품입니다. 라벨 값만 보여 드립니다." : answers.at ? "이 제품의 당류를 숫자로 말한 AI 답이 없습니다." : "AI 답을 아직 받지 않았습니다. 아래 질문 페이지에서 볼 수 있습니다."}</p>
        ) : (
          <ul className="talk">
            {talk.map((s) => {
              const mine = atServing(s, c.serving, c.unit);
              return (
                <li key={`${s.m} ${s.target}`}>
                  <p><b>{answers.models[s.m] ?? s.m}</b> {s.per ? `${s.per}${s.unit}에 ` : "기준 없이 "}당류 {s.sugar}g</p>
                  <p className="meta">
                    {mine !== null && `${c.serving}${c.unit}로 바꾸면 ${mine}g. `}
                    {nameOf(s.target) ?? "맛을 정하지 않음"} · <a href={questionUrl(s.q)}>GenRank에서 답 보기</a> <span className="date">({s.w})</span>
                  </p>
                  <blockquote>{s.line}</blockquote>
                </li>
              );
            })}
          </ul>
        )}
        <ul className="links">
          {c.questions.map((q) => (
            <li key={q}><a href={questionUrl(q)}>{answers.questions.find((x) => x.slug === q)?.text ?? `GenRank ${c.name} 질문`}</a></li>
          ))}
        </ul>
        <p className="meta">
          라벨 값은 <a href={catalog.source}>식품영양성분 표준데이터</a> {catalog.asOf} 기준입니다. 지금 파는 포장의 표시가 우선합니다.
        </p>
      </section>
    </>
  );
}
