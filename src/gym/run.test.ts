import { expect, it } from "vitest";
import { barbell } from "./model";
import { advance, createRun, drink, goalIndex, tap, weights } from "./run";

function simulate(rate: number, beer = false) {
  const r = createRun();
  const events: string[] = [];
  for (let i = 0; i < 60 * 90 && !r.done; i++) {
    if (i % Math.round(60 / rate) === 0) tap(r);
    if (beer) drink(r);
    advance(r, 1 / 60, (k) => events.push(k));
  }
  return { r, events };
}
it("sustained presses lead to four lifts and one failed final", () => {
  const { r, events } = simulate(5);
  expect(r.done).toBe(true);
  expect(r.weight).toBe(goalIndex);
  expect(weights[r.weight]).toBe(100);
  expect(events.filter((e) => e === "rep")).toHaveLength(4);
  expect(events.slice(-2)).toEqual(["strain", "crush"]);
  expect(r.time80).toBeGreaterThan(20);
  expect(r.progress).toBe(0);
});
it("can finish at three taps per second without boosts", () => {
  const { r } = simulate(3);
  expect(r.done).toBe(true);
  expect(r.time).toBeLessThan(60);
});
it("even very fast tapping cannot skip the scenes", () => {
  const { r } = simulate(30, true);
  expect(r.time).toBeGreaterThan(30);
  expect(r.time).toBeLessThan(45);
  expect(r.beers).toBeGreaterThan(0);
});
it("does not punish someone before the first tap", () => {
  const r = createRun();
  for (let i = 0; i < 120; i++) advance(r, 1 / 60, () => {});
  expect(r.fails).toBe(0);
  tap(r);
  for (let i = 0; i < 360; i++) advance(r, 1 / 60, () => {});
  expect(r.fails).toBe(1);
  expect(r.weight).toBe(0);
});
it("beer doubles effort and disappears", () => {
  const r = createRun();
  r.beerUntil = 1;
  expect(drink(r)).toBe(true);
  expect(drink(r)).toBe(false);
  r.effort = 0;
  tap(r);
  expect(r.effort).toBeCloseTo(0.64);
});
it("no tap can lift the bar after the collapse", () => {
  const { r } = simulate(6);
  const time = r.time;
  tap(r);
  advance(r, 0.1, () => {});
  expect(r.time).toBe(time);
  expect(r.progress).toBe(0);
});
it("renders every weight on the bar, including 60 kg and a rollback", () => {
  const bar = barbell();
  for (const step of [0, 1, 2, 3, 2, 3, 4, 0]) {
    bar.setWeight(step);
    const plates = bar.group.children.filter(
      (child) => child.visible && child.name === "plate",
    );
    expect(plates).toHaveLength(step === 0 ? 0 : step < 3 ? 2 : 4);
    expect(plates.filter((p) => p.position.x > 0)).toHaveLength(
      plates.length / 2,
    );
  }
});
