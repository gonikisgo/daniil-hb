import { describe, expect, it } from "vitest";
import {
  type Ball,
  breakRack,
  createBalls,
  deflectCue,
  type Geometry,
  rack,
  rackPositions,
  simulate,
} from "./billiards";

const g: Geometry = { w: 340, h: 560, r: 31, cx: 170, apexY: 314, cueY: 487 };
const ids = [2, 3, 4, 5, 6, 7, 8, 9, 11, 10, 12, 13, 15, 14, 0, 1];

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function settle(balls: Ball[]) {
  for (let t = 0; t < 8; t += 1 / 60) simulate(balls, g, 1 / 60);
}

describe("rack", () => {
  it("builds a 15-ball triangle with the cue ball behind the apex", () => {
    const balls = createBalls(ids);
    rack(balls, g);
    const pts = rackPositions(15, g.r, g.cx, g.apexY);
    expect(pts).toHaveLength(15);
    // Apex: a single ball on the centre line, nearest the cue.
    expect(pts[0]).toEqual({ x: g.cx, y: g.apexY });
    // Row 2 straddles the centre, rows climb up the table.
    expect(pts[1].x).toBeLessThan(g.cx);
    expect(pts[2].x).toBeGreaterThan(g.cx);
    expect(pts[1].y).toBeLessThan(pts[0].y);
    const cue = balls.find((b) => b.cue);
    expect(cue?.x).toBe(g.cx);
    expect(cue?.y).toBe(g.cueY);
    expect(balls.every((b) => b.asleep && b.z === 0)).toBe(true);
  });
});

describe("break", () => {
  it("rolls the cue to the rack before it can fall asleep at different frame rates", () => {
    for (const fps of [30, 60, 120]) {
      const balls = createBalls(ids);
      rack(balls, g);
      const cue = balls[balls.length - 1];
      cue.asleep = false;
      cue.vy = -(g.cueY - g.apexY) / 0.35;
      for (let i = 0; i < fps && cue.y - g.apexY > 2.15 * g.r; i++)
        simulate(balls, g, 1 / fps);
      expect(cue.y - g.apexY).toBeLessThanOrEqual(2.15 * g.r);
      expect(cue.asleep).toBe(false);
    }
  });
  it("pops every racked ball up and scatters them away from the impact", () => {
    const balls = createBalls(ids);
    rack(balls, g);
    breakRack(balls, { x: g.cx, y: g.apexY }, 0.8, seeded(7));
    const racked = balls.filter((b) => !b.cue);
    expect(racked.every((b) => !b.asleep && b.vz > 0)).toBe(true);
    // Balls sit right of the impact point and must fly right, not left.
    const right = racked.find((b) => b.x > g.cx + g.r);
    expect(right?.vx).toBeGreaterThan(0);
    const left = racked.find((b) => b.x < g.cx - g.r);
    expect(left?.vx).toBeLessThan(0);
    // The cue ball is untouched by the break itself.
    expect(balls.find((b) => b.cue)?.vx).toBe(0);
  });

  it("squirts the cue back against its incoming direction", () => {
    const balls = createBalls(ids);
    rack(balls, g);
    // createBalls marks the last entry as the cue ball.
    const cue = balls[balls.length - 1];
    // Travelled straight up the table (0, -1): must rebound downwards.
    deflectCue(cue, 0, -1, seeded(3));
    expect(cue.vy).toBeGreaterThan(0);
    expect(cue.asleep).toBe(false);
    // Travelled left (-1, 0): must rebound to the right.
    deflectCue(cue, -1, 0, seeded(5));
    expect(cue.vx).toBeGreaterThan(0);
  });

  it("lands every ball back on the felt inside the rails", () => {
    const balls = createBalls(ids);
    rack(balls, g);
    breakRack(balls, { x: g.cx, y: g.apexY }, 1, seeded(11));
    settle(balls);
    expect(balls.every((b) => b.asleep)).toBe(true);
    expect(balls.every((b) => b.z === 0)).toBe(true);
    for (const b of balls) {
      expect(b.x).toBeGreaterThanOrEqual(b.r - 0.01);
      expect(b.x).toBeLessThanOrEqual(g.w - b.r + 0.01);
      expect(b.y).toBeGreaterThanOrEqual(b.r - 0.01);
      expect(b.y).toBeLessThanOrEqual(g.h - b.r + 0.01);
    }
    // The resting pile must not keep balls overlapped: a covered ball is an
    // untappable one. Deterministic seed, so this can be strict.
    for (let i = 0; i < balls.length; i++) {
      for (let j = i + 1; j < balls.length; j++) {
        const a = balls[i];
        const b = balls[j];
        expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeGreaterThanOrEqual(
          a.r + b.r - 0.5,
        );
      }
    }
  });
});

describe("collisions", () => {
  it("separates overlapping balls and passes momentum along", () => {
    const balls = createBalls([0, 1, 2]);
    for (const b of balls) b.r = g.r;
    balls[0].x = 100;
    balls[0].y = 100;
    balls[0].asleep = false;
    balls[0].vx = 200;
    balls[1].x = 100 + g.r; // overlapping by half a ball
    balls[1].y = 100;
    balls[1].asleep = false;
    balls[2].x = 300;
    balls[2].y = 500;
    balls[2].asleep = true;
    simulate(balls, g, 1 / 60);
    const [a, b] = balls;
    expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeGreaterThanOrEqual(
      a.r + b.r - 0.5,
    );
    expect(b.vx).toBeGreaterThan(a.vx);
  });
});
