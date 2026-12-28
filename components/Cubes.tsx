"use client";
import { useEffect, useRef, useState } from "react";
import { at, grab, make, PAD, pose, step, tilt, type Cube } from "@/lib/physics";

// 조각이 적으면 크게 그려 쟁반이 비어 보이지 않게 한다
const size = (count: number) => (count <= 6 ? 64 : 46);
type Permission = { requestPermission?: () => Promise<string> };

// 삼성 인터넷의 어두운 화면은 CSS 색과 그림을 어둡게 바꾸지만 캔버스는 그대로 둔다. 각설탕이 희게 남도록 캔버스에 그린다.
function draw(c: HTMLCanvasElement) {
  const x = c.getContext("2d");
  if (!x) return;
  const r = devicePixelRatio || 1, half = c.clientHeight < c.clientWidth;
  let w = c.clientWidth, h = c.clientHeight;
  c.width = w * r;
  c.height = h * r;
  // 무늬는 46px 조각을 기준으로 그리고 크기에 맞춰 늘린다
  const k = w / 46;
  x.scale(r * k, r * k);
  w /= k;
  h /= k;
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

/** 각설탕 쟁반. 휴대폰을 기울이면 굴러가고, 손가락으로 한 조각씩 잡아 던질 수 있다. */
export default function Cubes({ count, label }: { count: number; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const gravity = useRef({ x: 0, y: 1 });
  const [needsAsk, setNeedsAsk] = useState(false);
  const [tilting, setTilting] = useState(false);

  // 화면을 떠날 때 떼지 않으면 제품 화면을 오갈 때마다 센서 처리기가 쌓인다
  const off = useRef<() => void>(undefined);
  const listen = () => {
    const on = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      gravity.current = tilt(e.beta, e.gamma, screen.orientation?.angle ?? 0);
      setTilting(true);
    };
    off.current?.();
    addEventListener("deviceorientation", on);
    off.current = () => removeEventListener("deviceorientation", on);
  };

  useEffect(() => {
    if (typeof DeviceOrientationEvent === "undefined") return;
    if ((DeviceOrientationEvent as unknown as Permission).requestPermission) setNeedsAsk(true);
    else listen();
    return () => off.current?.();
  }, []);

  useEffect(() => {
    const el = box.current!;
    const nodes = [...el.querySelectorAll<HTMLCanvasElement>(".cube")];
    const S = size(count);
    nodes.forEach(draw);
    let W = el.clientWidth;
    const H = el.clientHeight; // 높이는 CSS에서 고정
    const cols = Math.max(1, Math.floor((W - 2 * PAD) / (S + 10)));
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cubes: Cube[] = nodes.map((n, i) => make(
      PAD + S / 2 + 4 + (i % cols) * (S + 10),
      PAD + S / 2 + 4 + Math.floor(i / cols) * (S + 6),
      S, n.classList.contains("half") ? S / 2 : S,
      still ? 0 : (Math.random() - 0.5) * 2.4,
    ));
    const paint = () => cubes.forEach((cube, i) => {
      const m = pose(cube);
      nodes[i].style.transform = `translate(${m.x - cube.w / 2}px, ${m.y - cube.h / 2}px) rotate(${m.angle}rad)`;
      nodes[i].style.opacity = "1";
    });
    const settle = () => {
      if (still) for (let i = 0; i < 240; i++) step(cubes, gravity.current, W, H);
      paint();
    };
    settle();
    // 화면을 돌리거나 창 너비가 바뀌면 벽도 따라 움직인다
    const resized = new ResizeObserver(() => {
      if (el.clientWidth === W) return;
      W = el.clientWidth;
      settle();
    });
    resized.observe(el);
    let raf = 0;
    const loop = () => {
      step(cubes, gravity.current, W, H);
      paint();
      raf = requestAnimationFrame(loop);
    };
    if (!still) raf = requestAnimationFrame(loop);

    // 손가락마다 따로 한 조각씩 잡는다
    const held = new Map<number, Cube>();
    const spot = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      return { x: Math.max(PAD, Math.min(W - PAD, e.clientX - r.left)), y: Math.max(PAD, Math.min(H - PAD, e.clientY - r.top)) };
    };
    const down = (e: PointerEvent) => {
      const { x, y } = spot(e);
      const cube = cubes[at(cubes, x, y)];
      if (!cube || cube.held || still) return;
      grab(cube, x, y);
      held.set(e.pointerId, cube);
    };
    const move = (e: PointerEvent) => {
      const cube = held.get(e.pointerId);
      if (cube?.held) Object.assign(cube.held, spot(e));
    };
    const up = (e: PointerEvent) => {
      const cube = held.get(e.pointerId);
      if (cube) cube.held = undefined;
      held.delete(e.pointerId);
    };
    el.addEventListener("pointerdown", down);
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
    return () => {
      cancelAnimationFrame(raf);
      resized.disconnect();
      el.removeEventListener("pointerdown", down);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
    };
  }, [count]);

  const whole = Math.floor(count);
  return (
    <>
      <div className="tray" ref={box} role="img" aria-label={label}>
        {count === 0 && <p>각설탕 없음</p>}
        {Array.from({ length: Math.ceil(count) }, (_, i) => <canvas key={`${count}-${i}`} className={i < whole ? "cube" : "cube half"} style={{ width: size(count), height: i < whole ? size(count) : size(count) / 2 }} />)}
      </div>
      <p className="hint">
        {needsAsk && !tilting ? (
          <button type="button" className="tilt" onClick={async () => {
            const ok = await (DeviceOrientationEvent as unknown as Permission).requestPermission!().catch(() => "denied");
            setNeedsAsk(false);
            if (ok === "granted") listen();
          }}>기울여서 굴리기 켜기</button>
        ) : tilting ? "기울이거나 조각을 잡아 던져 보세요" : "조각을 잡아 던져 보세요"}
      </p>
    </>
  );
}
