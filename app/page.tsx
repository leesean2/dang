import Link from "next/link";
import { CartList } from "../components/Cart.tsx";
import FamilyView from "../components/FamilyView.tsx";
import { catalog, featured, flavors, fresh } from "../lib/data.ts";

export default function Home() {
  const items = catalog.families.flatMap((f) => flavors(f).map((x) => ({ code: x.code, name: x.name, g: x.g, href: `/p/${f.id}` })));
  return (
    <>
      <h1>AI가 저당이라던 그거, 각설탕 몇&nbsp;조각?</h1>
      <FamilyView f={featured()} />
      <CartList items={items} />
      <section>
        <h2>다른 추천 제품</h2>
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
