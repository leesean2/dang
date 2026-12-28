"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

const KEY = "dang.cart";
const read = (): string[] => { try { const v = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };
const write = (v: string[]) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} dispatchEvent(new Event(KEY)); };

function useCart() {
  const [codes, set] = useState<string[]>([]);
  useEffect(() => {
    const sync = () => set(read());
    sync();
    addEventListener(KEY, sync);
    return () => removeEventListener(KEY, sync);
  }, []);
  return codes;
}

export function AddToCart({ code }: { code: string }) {
  const codes = useCart();
  const has = codes.includes(code);
  return (
    <button type="button" className="primary" aria-pressed={has} onClick={() => write(has ? codes.filter((c) => c !== code) : [...codes, code])}>
      {has ? "장볼 목록에서 빼기" : "장볼 목록에 담기"}
    </button>
  );
}

export type Item = { code: string; name: string; href: string; g: number };

export function CartList({ items }: { items: Item[] }) {
  const codes = useCart();
  const mine = items.filter((i) => codes.includes(i.code));
  if (!mine.length) return null;
  return (
    <section>
      <h2>장볼 목록</h2>
      <ul className="rows">
        {mine.map((i) => (
          <li key={i.code}>
            <Link href={i.href}>{i.name}</Link>
            <span>하루 한 번, 일주일에 {Math.round(i.g * 70) / 10}g</span>
            <button type="button" className="text" onClick={() => write(codes.filter((c) => c !== i.code))}>빼기</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
