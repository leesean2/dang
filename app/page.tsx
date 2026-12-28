import Link from "next/link";
import { CartList } from "../components/Cart.tsx";
import FamilyView from "../components/FamilyView.tsx";
import { answers, asked, catalog, featured, flavors, fresh, questions } from "../lib/data.ts";

export const metadata = { alternates: { canonical: "/" } };

export default function Home() {
  const items = catalog.families.flatMap((f) => flavors(f).map((x) => ({ code: x.code, name: x.name, g: x.g, href: `/p/${f.id}` })));
  return (
    <>
      <h1>AI가 저당이라던 그거, 각설탕 몇&nbsp;조각?</h1>
      <p className="lead">마트에서 AI가 추천한 제품을 담기 전에, 당류를 확인하세요.</p>
      <FamilyView f={featured()} />
      <CartList items={items} />
      <section>
        <h2>이번 주 AI에게 물은 것</h2>
        {answers.weeks[0] && <p className="meta">{answers.weeks[0]} 주 측정</p>}
        <ul className="rows">
          {questions().map((q) => (
            <li key={q.slug}>
              <Link href={`/q/${q.slug}`}>{q.text}</Link>
              <span>추천 이름 {asked(q.slug).length}개 중 {asked(q.slug).filter((r) => r.g).length}개의 당류 확인</span>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2>다른 제품</h2>
        <ul className="rows">
          {catalog.categories.map((c) => {
            const names = fresh(c.id);
            return (
              <li key={c.id}>
                <Link href={`/c/${c.id}`}>{c.name}</Link>
                <span>{names.length ? `이번 주 새 이름: ${names.slice(0, 3).join(", ")}` : `제품군 ${catalog.families.filter((f) => f.category === c.id).length}개`}</span>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
