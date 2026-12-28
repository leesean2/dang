import assert from "node:assert/strict";
import test from "node:test";
import { at, grab, make, PAD, pose, step, tilt, type Cube } from "../lib/physics.ts";

const W = 355, H = 220;
const tray = (n: number) => Array.from({ length: n }, (_, i) => make(36 + (i % 6) * 56, 36 + Math.floor(i / 6) * 52, 46, 46, ((i % 5) - 2) * 0.2));
const run = (cubes: Cube[], gx: number, gy: number, frames: number) => { for (let i = 0; i < frames; i++) step(cubes, { x: gx, y: gy }, W, H); };

function sound(cubes: Cube[]) {
  for (const c of cubes) {
    for (const q of c.p) assert.ok(q.x >= PAD - 0.5 && q.x <= W - PAD + 0.5 && q.y >= PAD - 0.5 && q.y <= H - PAD + 0.5);
    assert.ok(Math.abs(Math.hypot(c.p[1].x - c.p[0].x, c.p[1].y - c.p[0].y) - c.w) < 3, "모양이 유지된다");
  }
  for (let i = 0; i < cubes.length; i++)
    for (let j = i + 1; j < cubes.length; j++) {
      const a = pose(cubes[i]), b = pose(cubes[j]);
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 36, `${i}와 ${j}가 겹쳤다`);
    }
}

test("16조각이 사방으로 기울여도 쟁반 안에서 겹치지 않는다", () => {
  const cubes = tray(16);
  for (const [x, y] of [[0, 1], [-1, 0.4], [1, 0.4], [0, -1], [0, 1]]) {
    run(cubes, x, y, 240);
    sound(cubes);
  }
});

test("위로 기울이면 천장에 닿는다", () => {
  const cubes = tray(3);
  run(cubes, 0, 1, 120);
  assert.ok(pose(cubes[0]).y > H - 60);
  run(cubes, 0, -1, 120);
  assert.ok(cubes.every((c) => pose(c).y < 70));
});

test("잡은 조각만 따라오고, 놓으면 다시 떨어진다", () => {
  const cubes = tray(3);
  run(cubes, 0, 1, 180);
  const before = cubes.map((c) => pose(c).x);
  const m = pose(cubes[1]);
  assert.equal(at(cubes, m.x, m.y), 1);
  grab(cubes[1], m.x, m.y);
  for (let i = 0; i < 60; i++) { cubes[1].held!.x = m.x; cubes[1].held!.y = 40; step(cubes, { x: 0, y: 1 }, W, H); }
  assert.ok(pose(cubes[1]).y < 60);
  assert.ok(Math.abs(pose(cubes[0]).x - before[0]) < 4 && Math.abs(pose(cubes[2]).x - before[2]) < 4);
  cubes[1].held = undefined;
  run(cubes, 0, 1, 180);
  assert.ok(pose(cubes[1]).y > H - 60);
});

test("던지면 돌면서 날아가고, 결국 멈춘다", () => {
  const cubes = tray(3);
  run(cubes, 0, 1, 180);
  const m = pose(cubes[0]);
  grab(cubes[0], m.x + 18, m.y - 18);
  let turned = 0;
  for (let i = 0; i < 40; i++) { Object.assign(cubes[0].held!, { x: m.x + i * 6, y: 60 }); step(cubes, { x: 0, y: 1 }, W, H); turned = Math.max(turned, Math.abs(pose(cubes[0]).angle)); }
  assert.ok(turned > 0.3, "모서리를 잡으면 매달려 돈다");
  cubes[0].held = undefined;
  run(cubes, 0, 1, 600);
  const rest = cubes.map((c) => pose(c));
  run(cubes, 0, 1, 30);
  cubes.forEach((c, i) => assert.ok(Math.hypot(pose(c).x - rest[i].x, pose(c).y - rest[i].y) < 2, "떨지 않는다"));
  sound(cubes);
});

test("평평하게 두면 아래로, 윗부분을 수평 아래로 내리면 위로 간다", () => {
  assert.ok(tilt(0, 0, 0).y > 0);
  assert.ok(tilt(50, 0, 0).y > 0);
  assert.ok(tilt(-45, 0, 0).y < 0);
  assert.ok(tilt(0, -20, 0).x < 0 && tilt(0, 20, 0).x > 0);
});
