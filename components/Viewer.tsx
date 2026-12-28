"use client";
import { useState } from "react";
import { cubes, CUBE_G } from "../lib/sugar.ts";
import { AddToCart } from "./Cart.tsx";
import Cubes from "./Cubes.tsx";

type Flavor = { code: string; name: string; maker: string; per100: number; g: number; cubes: number };

const words = (g: number, n: number) => (g <= 0 ? "각설탕 없음" : g < CUBE_G / 2 ? "각설탕 반 조각도 안 됨" : `각설탕 ${n}조각`);

export default function Viewer({ flavors, serving, unit, first }: { flavors: Flavor[]; serving: number; unit: string; first: string }) {
  const [code, setCode] = useState(first);
  const [days, setDays] = useState(1);
  const [note, setNote] = useState("");
  const f = flavors.find((x) => x.code === code) ?? flavors[0];
  const g = Math.round(f.g * days * 10) / 10;
  const n = cubes(g);

  const share = async () => {
    const data = { title: `${f.name}: ${serving}${unit}에 당류 ${f.g}g`, url: location.href.split("#")[0] };
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard.writeText(`${data.title} ${data.url}`); setNote("링크를 복사했습니다."); }
    } catch {}
  };

  return (
    <section className="viewer">
      <p className="name">{f.name}</p>
      <p className="big" aria-live="polite"><b>{g}g</b> {words(g, n)}</p>
      <div className="seg" role="group" aria-label="양">
        <button type="button" aria-pressed={days === 1} onClick={() => setDays(1)}>한 번 {serving}{unit}</button>
        <button type="button" aria-pressed={days === 7} onClick={() => setDays(7)}>하루 한 번, 일주일</button>
      </div>
      <Cubes count={n} label={`${f.name} 당류 ${g}g, ${words(g, n)}`} />
      {flavors.length > 1 && (
        <fieldset>
          <legend>같은 이름, 다른 맛{flavors[0].per100 > 0 && flavors.at(-1)!.per100 / flavors[0].per100 >= 3 ? `, 당류 ${Math.floor(flavors.at(-1)!.per100 / flavors[0].per100)}배 차이` : ""} ({serving}{unit}당)</legend>
          {flavors.map((x) => (
            <label key={x.code}>
              <input type="radio" name="flavor" checked={x.code === f.code} onChange={() => setCode(x.code)} />
              <span>{x.name}</span>
              <b>{x.g}g</b>
            </label>
          ))}
        </fieldset>
      )}
      <p className="src">자료 속 이름 “{f.name}”, {f.maker}, 100{unit}당 {f.per100}g</p>
      <div className="actions">
        <AddToCart code={f.code} />
        <button type="button" className="secondary" onClick={share}>보내기</button>
      </div>
      <p role="status">{note}</p>
    </section>
  );
}
