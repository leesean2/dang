// 각설탕 하나는 네 꼭짓점과 그 사이 길이 6개다(Verlet). 겹치면 파고든 꼭짓점과 변을 밀어내서 저절로 돌고 구른다.
export const PAD = 8;
type Point = { x: number; y: number; ox: number; oy: number };
export type Cube = { p: Point[]; w: number; h: number; held?: { x: number; y: number; u: number; v: number } };
type Vec = { x: number; y: number };

const LINKS = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]];
const MAX = 10; // 한 번에 이보다 많이 움직이면 조각이 서로 뚫고 지나간다

/** 기울기 센서 값을 당기는 방향으로 바꾼다. 바닥에 평평하게 둔 휴대폰(beta 0)에서는 아래로 내려앉고,
 * 윗부분이 수평보다 15도 넘게 내려가야 위로 간다. turn은 화면이 돌아간 각도다. */
export function tilt(beta: number, gamma: number, turn: number) {
  const clamp = (v: number) => Math.max(-1, Math.min(1, v));
  const [side, down] = turn === 90 ? [beta, -gamma] : turn === 270 ? [-beta, gamma] : [gamma, beta];
  return { x: clamp(side / 30), y: clamp((down + 15) / 30) };
}

export function make(cx: number, cy: number, w: number, h: number, angle = 0): Cube {
  const c = Math.cos(angle), s = Math.sin(angle);
  const p = [[-w, -h], [w, -h], [w, h], [-w, h]].map(([dx, dy]) => {
    const x = cx + (dx * c - dy * s) / 2, y = cy + (dx * s + dy * c) / 2;
    return { x, y, ox: x, oy: y };
  });
  return { p, w, h };
}

export function pose(c: Cube) {
  const [a, b, , d] = c.p;
  return { x: (b.x + d.x) / 2, y: (b.y + d.y) / 2, angle: Math.atan2(b.y - a.y, b.x - a.x) };
}

/** 손가락 아래 조각. 위에 그려진 것부터 찾는다. */
export function at(cubes: Cube[], x: number, y: number) {
  for (let i = cubes.length - 1; i >= 0; i--) {
    const m = pose(cubes[i]);
    const dx = x - m.x, dy = y - m.y, c = Math.cos(m.angle), s = Math.sin(m.angle);
    // 작은 조각도 손가락으로 잡을 수 있게 6px 넓게 본다
    if (Math.abs(dx * c + dy * s) <= cubes[i].w / 2 + 6 && Math.abs(dy * c - dx * s) <= cubes[i].h / 2 + 6) return i;
  }
  return -1;
}

export function grab(c: Cube, x: number, y: number) {
  // 조각 안의 어느 곳을 잡았는지(0~1) 기억한다. 그 한 점만 끌면 나머지는 매달려 흔들리고 돈다.
  const [a, b, , d] = c.p;
  const part = (to: Point, size: number) => Math.max(0, Math.min(1, ((x - a.x) * (to.x - a.x) + (y - a.y) * (to.y - a.y)) / (size * size)));
  c.held = { x, y, u: part(b, c.w), v: part(d, c.h) };
}

const dot = (q: Vec, n: Vec) => q.x * n.x + q.y * n.y;

function collide(a: Cube, b: Cube) {
  let best = Infinity, n: Vec = { x: 0, y: 0 }, edge = a, other = b;
  const ma = pose(a), mb = pose(b);
  if (Math.hypot(ma.x - mb.x, ma.y - mb.y) > (Math.hypot(a.w, a.h) + Math.hypot(b.w, b.h)) / 2) return;
  for (const [own, m] of [[a, ma], [b, mb]] as const) {
    for (const axis of [m.angle, m.angle + Math.PI / 2]) {
      const u = { x: Math.cos(axis), y: Math.sin(axis) };
      const pa = a.p.map((q) => dot(q, u)), pb = b.p.map((q) => dot(q, u));
      const over = Math.min(Math.max(...pa) - Math.min(...pb), Math.max(...pb) - Math.min(...pa));
      if (over <= 0) return;
      if (over < best) {
        best = over;
        edge = own;
        other = own === a ? b : a;
        const mine = own === a ? ma : mb, its = own === a ? mb : ma;
        const sign = dot(its, u) < dot(mine, u) ? -1 : 1;
        n = { x: u.x * sign, y: u.y * sign };
      }
    }
  }
  const [e1, e2] = [...edge.p].sort((p, q) => dot(q, n) - dot(p, n));
  const v = other.p.reduce((low, q) => (dot(q, n) < dot(low, n) ? q : low));
  const depth = dot(e1, n) - dot(v, n);
  if (depth <= 0) return;
  // 손에 잡힌 조각은 밀리지 않는다
  const share = other.held ? 0 : edge.held ? 1 : 0.5;
  v.x += n.x * depth * share;
  v.y += n.y * depth * share;
  const ex = e2.x - e1.x, ey = e2.y - e1.y;
  const t = Math.max(0, Math.min(1, ((v.x - e1.x) * ex + (v.y - e1.y) * ey) / (ex * ex + ey * ey || 1)));
  const k = (depth * (1 - share)) / (t * t + (1 - t) * (1 - t));
  e1.x -= n.x * k * (1 - t);
  e1.y -= n.y * k * (1 - t);
  e2.x -= n.x * k * t;
  e2.y -= n.y * k * t;
}

export function step(cubes: Cube[], g: Vec, W: number, H: number) {
  for (const c of cubes) {
    for (const q of c.p) {
      let vx = (q.x - q.ox) * 0.98 + g.x * 0.6, vy = (q.y - q.oy) * 0.98 + g.y * 0.6;
      const speed = Math.hypot(vx, vy);
      if (speed > MAX) { vx *= MAX / speed; vy *= MAX / speed; }
      q.ox = q.x; q.oy = q.y; q.x += vx; q.y += vy;
    }
  }
  for (let pass = 0; pass < 8; pass++) {
    for (const c of cubes) {
      if (c.held) {
        const { x, y, u, v } = c.held;
        const share = [(1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v];
        const sum = share.reduce((t, k) => t + k * k, 0);
        const dx = x - c.p.reduce((t, q, i) => t + q.x * share[i], 0), dy = y - c.p.reduce((t, q, i) => t + q.y * share[i], 0);
        // 손가락이 멀리 뛰어도 조금씩 따라가 다른 조각을 뚫지 않는다
        const step = Math.min(1, 3 / (Math.hypot(dx, dy) || 1)) / sum;
        c.p.forEach((q, i) => { q.x += dx * step * share[i]; q.y += dy * step * share[i]; });
      }
      for (const [i, j] of LINKS) {
        const a = c.p[i], b = c.p[j];
        const rest = j - i === 2 ? Math.hypot(c.w, c.h) : i % 2 === 0 ? c.w : c.h;
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, k = (d - rest) / d / 2;
        a.x += dx * k; a.y += dy * k; b.x -= dx * k; b.y -= dy * k;
      }
    }
    for (let i = 0; i < cubes.length; i++)
      for (let j = i + 1; j < cubes.length; j++) collide(cubes[i], cubes[j]);
    for (const c of cubes) {
      for (const q of c.p) {
        // 벽에 닿으면 살짝 튀고, 벽을 따라 걸려서 조각이 넘어지며 구른다
        if (q.x < PAD || q.x > W - PAD) { const vx = q.x - q.ox; q.x = Math.max(PAD, Math.min(W - PAD, q.x)); q.ox = q.x + (Math.abs(vx) > 2 ? vx * 0.4 : 0); q.oy += (q.y - q.oy) * 0.15; }
        if (q.y < PAD || q.y > H - PAD) { const vy = q.y - q.oy; q.y = Math.max(PAD, Math.min(H - PAD, q.y)); q.oy = q.y + (Math.abs(vy) > 2 ? vy * 0.4 : 0); q.ox += (q.x - q.ox) * 0.15; }
      }
    }
  }
}
