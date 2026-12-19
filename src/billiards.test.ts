import { expect, it } from "vitest";
import { guide, rack, shoot, step } from "./billiards";

function run(angle: number, power: number, h = 560) {
  const t = rack(h);
  t.angle = angle;
  t.power = power;
  shoot(t);
  for (let i = 0; i < 5 * 180; i++) step(t, 1 / 180);
  return t;
}
it("racks fifteen balls with no overlap and a centred cue", () => {
  const t = rack(560);
  expect(t.balls).toHaveLength(16);
  for (const [i, a] of t.balls.entries())
    for (const b of t.balls.slice(i + 1))
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(2 * t.r);
  expect(guide(t)[1].y).toBeCloseTo(t.balls[0].y + 2 * t.r);
});
it("does not break the rack on a miss", () => {
  const t = run(0.8, 0.21);
  expect(t.hit).toBe(false);
  expect(t.balls.slice(0, 15)).toEqual(rack(t.h).balls.slice(0, 15));
});
it("stops through friction at all shot strengths", () => {
  for (const h of [430, 560, 780])
    for (const power of [0.2, 0.55, 1]) {
      const t = run(0, power, h);
      expect(t.hit).toBe(true);
      expect(t.balls.every((b) => !b.vx && !b.vy)).toBe(true);
    }
});
it("pockets a ball and restores it at the next rack", () => {
  const t = rack(600);
  Object.assign(t.balls[15], { x: 30, y: 300, vx: -600 });
  for (let i = 0; i < 20; i++) step(t, 1 / 180);
  expect(t.balls[15].sunk).toBe(true);
  expect(rack(600).balls.every((b) => !b.sunk)).toBe(true);
});
it("predicts a bank and conserves direction across a rail", () => {
  const t = rack(560);
  t.angle = 1.28;
  expect(guide(t)).toHaveLength(3);
  t.power = 0.5;
  shoot(t);
  for (let i = 0; i < 40; i++) step(t, 1 / 180);
  expect(t.balls[15].vx).toBeLessThan(0);
});
it("transfers momentum only to the struck ball", () => {
  const t = rack(560);
  const a = t.balls[15],
    b = t.balls[0];
  a.y = b.y + 2 * t.r + 0.1;
  a.vy = -140;
  step(t, 1 / 180);
  expect(b.vy).toBeLessThan(-130);
  expect(Math.abs(a.vy)).toBeLessThan(6);
});
