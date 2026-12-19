import { expect, it } from "vitest";
import { barbell } from "./model";
import { advance, createRun, drink, goalIndex, tap, weights } from "./run";

function press(r: ReturnType<typeof createRun>, times = 12) {
  for (let i = 0; i < times; i++) tap(r);
}

it("taps lift the bar and a locked-out rep adds weight", () => {
  const r = createRun();
  const before = r.progress;
  tap(r);
  expect(r.progress).toBeGreaterThan(before);
  press(r, 10);
  advance(r, 0.001, () => {});
  expect(r.weight).toBe(1);
  expect(weights[r.weight]).toBe(40);
  expect(r.reps).toBe(1);
  expect(r.progress).toBeLessThan(1);
});

it("an idle bar sinks to the chest and costs a weight step", () => {
  const r = createRun();
  r.weight = 2;
  r.progress = 0.3;
  const kinds: string[] = [];
  for (let i = 0; i < 60 * 4; i++)
    advance(r, 1 / 60, (kind) => kinds.push(kind));
  expect(r.fails).toBeGreaterThan(0);
  expect(kinds).toContain("fail");
  expect(r.weight).toBeLessThan(2);
  expect(r.progress).toBeGreaterThan(0);
  expect(r.grace).toBeGreaterThan(0);
});

it("beer appears on schedule, boosts taps and then expires", () => {
  const r = createRun();
  advance(r, 4.4, () => {});
  expect(r.beerUntil).toBe(0);
  advance(r, 0.2, () => {});
  expect(r.beerUntil).toBeGreaterThan(r.time);
  expect(drink(r)).toBe(true);
  expect(r.beers).toBe(1);
  expect(r.boost).toBe(5);
  const weak = createRun();
  const boosted = createRun();
  boosted.boost = 3;
  tap(weak);
  tap(boosted);
  expect(boosted.progress - 0.22).toBeCloseTo((weak.progress - 0.22) * 2.2, 5);
  advance(r, 5.1, () => {});
  expect(r.boost).toBe(0);
  r.beerUntil = r.time + 1;
  const kinds: string[] = [];
  advance(r, 1.2, (kind) => kinds.push(kind));
  expect(kinds).toContain("beer-gone");
  expect(r.beerUntil).toBe(0);
});

it("locking out 100 kg wins and stops the run", () => {
  const r = createRun();
  r.weight = goalIndex;
  r.progress = 0.95;
  const kinds: string[] = [];
  tap(r);
  advance(r, 0.001, (kind) => kinds.push(kind));
  expect(r.won).toBe(true);
  expect(kinds).toContain("win");
  expect(r.progress).toBe(1);
  const time = r.time;
  tap(r);
  advance(r, 2, (kind) => kinds.push(kind));
  expect(r.time).toBe(time);
  expect(r.weight).toBe(goalIndex);
});
it("renders every weight on the bar, including 60 kg and a rollback", () => {
  const bar = barbell();
  for (const step of [0, 1, 2, 3, 2, 3, 4, 0]) {
    bar.setWeight(step);
    const plates = bar.group.children.filter(
      (child) => child.visible && Math.abs(child.position.x) > 0.55,
    );
    expect(plates).toHaveLength(step === 0 ? 0 : step < 3 ? 2 : 4);
    expect(plates.filter((p) => p.position.x > 0)).toHaveLength(
      plates.length / 2,
    );
  }
});
