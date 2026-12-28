"use client";
import { useEffect, useRef } from "react";
import { cubes } from "../lib/sugar.ts";

const S = 16, GAP = 3, PAD = 4;

/** 목록의 작은 각설탕. 흰 조각은 가장 적은 맛, 빈 조각은 맛에 따라 더 들어갈 수 있는 만큼이다. 당류 숫자는 옆에 글로 있다. */
export default function Mini({ lo, hi = lo }: { lo: number; hi?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const min = cubes(lo), max = cubes(hi);
  const w = Math.ceil(max) * (S + GAP) - GAP + PAD * 2, h = S + PAD * 2;
  // 삼성 인터넷의 어두운 화면이 흰 상자를 검게 바꾸지 않게 캔버스에 그린다
  useEffect(() => {
    const c = ref.current, x = c?.getContext("2d");
    if (!c || !x) return;
    const r = devicePixelRatio || 1;
    c.width = w * r;
    c.height = h * r;
    x.scale(r, r);
    x.fillStyle = "#2a2721";
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < Math.ceil(max); i++) {
      const left = PAD + i * (S + GAP);
      const part = (n: number) => Math.max(0, Math.min(1, n - i)) * S;
      x.strokeStyle = "#8d877a";
      x.strokeRect(left + 0.5, PAD + S - part(max) + 0.5, S - 1, part(max) - 1);
      x.fillStyle = "#fff";
      if (part(min)) x.fillRect(left, PAD + S - part(min), S, part(min));
    }
  }, [min, max, w, h]);
  return max ? <canvas ref={ref} className="mini" style={{ width: w, height: h }} aria-hidden="true" /> : null;
}
