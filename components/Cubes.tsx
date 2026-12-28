"use client";
import { useEffect, useRef, useState } from "react";

const S = 46;
const PAD = 8;
type Body = { x: number; y: number; vx: number; vy: number; h: number };
type Permission = { requestPermission?: () => Promise<string> };

// 삼성 인터넷의 어두운 화면은 CSS 색과 그림을 어둡게 바꾸지만 캔버스는 그대로 둔다. 각설탕이 희게 남도록 캔버스에 그린다.
function draw(c: HTMLCanvasElement) {
  const x = c.getContext("2d");
  if (!x) return;
  const r = devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight, half = h < w;
  c.width = w * r;
  c.height = h * r;
  x.scale(r, r);
  x.beginPath();
  if (x.roundRect) x.roundRect(0, 0, w, h, 5); else x.rect(0, 0, w, h);
  x.clip();
  x.fillStyle = "#fff";
  x.fillRect(0, 0, w, h);
  x.fillStyle = "#cfc8b8";
  x.fillRect(0, h - (half ? 4 : 7), w, 7);
  x.fillStyle = "#d8d2c4";
  for (const [cx, cy, s] of half ? [[9, 9, 1.3], [27, 7, 1], [36, 13, 1.2]] : [[9, 11, 1.3], [27, 7, 1], [36, 20, 1.4], [17, 26, 1], [30, 33, 1.2], [8, 35, 1]]) {
    x.beginPath();
    x.arc(cx, cy, s, 0, Math.PI * 2);
    x.fill();
  }
}

/** 각설탕 쟁반. 휴대폰을 기울이거나 손가락으로 끌면 굴러간다. */
export default function Cubes({ count, label }: { count: number; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const gravity = useRef({ x: 0, y: 1 });
  const [needsAsk, setNeedsAsk] = useState(false);
  const [tilting, setTilting] = useState(false);

  const listen = () => {
    addEventListener("deviceorientation", (e) => {
      if (e.gamma == null || e.beta == null) return;
      const clamp = (v: number) => Math.max(-1, Math.min(1, v));
      // 바닥에 눕힌 휴대폰(beta 0)에서도 각설탕이 떠 있지 않게 아래로 조금 당긴다.
      const turn = screen.orientation?.angle ?? 0;
      const [side, down] = turn === 90 ? [e.beta, -e.gamma] : turn === 270 ? [-e.beta, e.gamma] : [e.gamma, e.beta];
      gravity.current = { x: clamp(side / 30), y: clamp((down + 15) / 30) };
      setTilting(true);
    });
  };

  useEffect(() => {
    if (typeof DeviceOrientationEvent === "undefined") return;
    if ((DeviceOrientationEvent as unknown as Permission).requestPermission) setNeedsAsk(true);
    else listen();
  }, []);

  useEffect(() => {
    const el = box.current!;
    const nodes = [...el.querySelectorAll<HTMLCanvasElement>(".cube")];
    nodes.forEach(draw);
    const W = el.clientWidth, H = el.clientHeight;
    const cols = Math.max(1, Math.floor(W / (S + 8)));
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const bodies: Body[] = nodes.map((n, i) => {
      const h = n.classList.contains("half") ? S / 2 : S;
      const row = Math.floor(i / cols);
      return {
        x: (W - cols * (S + 8)) / 2 + (i % cols) * (S + 8) + (row % 2) * 6,
        y: still ? H - PAD - (row + 1) * (S + 2) + (S - h) : -S - row * (S + 14) - (i % cols) * 9,
        vx: 0, vy: 0, h,
      };
    });
    const paint = () => bodies.forEach((b, i) => { nodes[i].style.transform = `translate(${b.x}px, ${b.y}px)`; nodes[i].style.opacity = "1"; });
    paint();
    let raf = 0;
    const step = () => {
      const g = gravity.current;
      for (const b of bodies) {
        b.vx = (b.vx + g.x * 0.7) * 0.96;
        b.vy = (b.vy + g.y * 0.7) * 0.96;
        b.x += b.vx;
        b.y += b.vy;
      }
      // 겹친 만큼 짧은 쪽 축으로 밀어낸다
      for (let pass = 0; pass < 4; pass++) {
        for (let i = 0; i < bodies.length; i++)
          for (let j = i + 1; j < bodies.length; j++) {
            const a = bodies[i], b = bodies[j];
            const ox = S - Math.abs(a.x - b.x);
            const oy = Math.min(a.y + a.h - b.y, b.y + b.h - a.y);
            if (ox <= 0 || oy <= 0) continue;
            if (ox < oy) {
              const d = (a.x < b.x ? ox : -ox) / 2;
              a.x -= d; b.x += d; a.vx *= 0.5; b.vx *= 0.5;
            } else {
              const d = (a.y < b.y ? oy : -oy) / 2;
              a.y -= d; b.y += d; a.vy *= 0.5; b.vy *= 0.5;
            }
          }
        for (const b of bodies) {
          if (b.x < PAD || b.x > W - S - PAD) { b.x = Math.max(PAD, Math.min(W - S - PAD, b.x)); b.vx *= -0.3; }
          if (b.y > H - PAD - b.h) { b.y = H - PAD - b.h; b.vy *= -0.25; }
          if (b.y < 0 && b.vy < 0) { b.y = 0; b.vy = 0; }
        }
      }
      paint();
      raf = requestAnimationFrame(step);
    };
    if (!still) raf = requestAnimationFrame(step);

    let last: { x: number; y: number } | null = null;
    const down = (e: PointerEvent) => { last = { x: e.clientX, y: e.clientY }; };
    const move = (e: PointerEvent) => {
      if (!last) return;
      for (const b of bodies) { b.vx += (e.clientX - last.x) * 0.12; b.vy += (e.clientY - last.y) * 0.25; }
      last = { x: e.clientX, y: e.clientY };
    };
    const up = () => { last = null; };
    el.addEventListener("pointerdown", down);
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointerdown", down);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
    };
  }, [count]);

  const whole = Math.floor(count);
  return (
    <>
      <div className="tray" ref={box} role="img" aria-label={label}>
        {count === 0 && <p>각설탕 없음</p>}
        {Array.from({ length: Math.ceil(count) }, (_, i) => <canvas key={`${count}-${i}`} className={i < whole ? "cube" : "cube half"} />)}
      </div>
      <p className="hint">
        {needsAsk && !tilting ? (
          <button type="button" className="text" onClick={async () => {
            const ok = await (DeviceOrientationEvent as unknown as Permission).requestPermission!().catch(() => "denied");
            setNeedsAsk(false);
            if (ok === "granted") listen();
          }}>기울여서 굴리기 켜기</button>
        ) : tilting ? "휴대폰을 기울여 보세요" : "손가락으로 밀어 보세요"}
      </p>
    </>
  );
}
