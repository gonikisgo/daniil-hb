import { expect, it } from "vitest";
import { advance, createRun, duration, lanes, trick } from "./run";
import type { Kind } from "./world";

it("runs for 90 seconds and finishes even with collisions", () => {
  const r = createRun();
  for (let i = 0; i < duration * 60 + 1; i++) advance(r, 1 / 60, () => {});
  expect(r.time).toBe(90);
  expect(r.items).toHaveLength(0);
  expect(r.next).toBe(lanes.length);
  expect(r.hits).toBeGreaterThan(0);
  expect(r.speed).toBe(0);
  expect(r.meters).toBeGreaterThan(900);
});
it("scores once per drink, protects and then spills half a litre", () => {
  const r = createRun();
  r.time = 12;
  r.next = 12;
  function cross(kind: Kind) {
    r.items.push({ x: 0, z: -0.05, kind });
    advance(r, 0.02, () => {});
  }
  cross("beer");
  expect(r.lastSip).toBe(r.time);
  cross("beer");
  cross("shot");
  expect(r.beers).toBe(2);
  expect(r.boost).toBeGreaterThan(0);
  cross("pickle");
  cross("tree");
  expect(r.hits).toBe(0);
  r.guard = 0;
  cross("rock");
  expect(r.beers).toBe(1);
  expect(r.drinks).toBe(2);
  expect(r.hits).toBe(1);
  expect(r.stumble).toBe(-1);
  cross("tree");
  expect(r.stumble).toBe(1);
  expect(r.hits).toBe(2);
});
it("slows the final jump at the apex and stops moving on impact", () => {
  const r = createRun();
  r.time = 83;
  r.next = lanes.length;
  const distances = [];
  for (let i = 0; i < 5; i++) {
    const before = r.meters;
    for (let j = 0; j < 60; j++) advance(r, 1 / 60, () => {});
    distances.push(r.meters - before);
  }
  expect(distances[1]).toBeLessThan(distances[0] / 2);
  expect(distances[3]).toBeGreaterThan(distances[2] * 2);
  expect(distances[4]).toBe(0);
});
it("rewards a trick over a skier and only crashes without the jump", () => {
  const r = createRun();
  r.time = 12;
  r.next = r.wave = lanes.length;
  const skier = () => r.items.push({ kind: "skier", x: 0, z: -0.05 });
  const wait = (seconds: number) => {
    for (let i = 0; i < seconds * 60; i++) advance(r, 1 / 60, () => {});
  };
  expect(trick(r, "flip")).toBe(true);
  wait(0.45);
  expect(trick(r, "spin")).toBe(true);
  expect(r.grab).toBe(true);
  skier();
  wait(0.8);
  expect([r.hits, r.beers, r.tricks, r.air]).toEqual([0, 1, 1, 0]);
  expect(r.message).toBe("Сальто + грэб +0,5 л");
  skier();
  skier();
  wait(0.1);
  expect([r.hits, r.beers]).toEqual([1, 0]);
});
it("cannot jump a tree and spoils the trick", () => {
  const r = createRun();
  r.time = 12;
  r.next = r.wave = lanes.length;
  trick(r, "spin");
  for (let i = 0; i < 28; i++) advance(r, 1 / 60, () => {});
  r.items.push({ kind: "tree", x: 0, z: -0.05 });
  for (let i = 0; i < 60; i++) advance(r, 1 / 60, () => {});
  expect([r.hits, r.tricks]).toEqual([1, 0]);
});
it("rides backwards until the finale turns him around", () => {
  const r = createRun();
  r.time = 78;
  r.next = r.wave = lanes.length;
  trick(r, "switch");
  for (let i = 0; i < 50; i++) advance(r, 1 / 60, () => {});
  expect(r.stance).toBeGreaterThan(0.95);
  for (let i = 0; i < 120; i++) advance(r, 1 / 60, () => {});
  expect(r.stance).toBeLessThan(0.01);
  expect(trick(r, "spin")).toBe(false);
});
