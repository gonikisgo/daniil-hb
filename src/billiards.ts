// Pure physics for the wake-up break: a top-down table plane (x, y) plus a
// height (z), so struck balls pop into the air and fall back onto the felt
// like real bullets from a break. No DOM and no React here — the vitest suite
// runs the same simulation headless.

export type Ball = {
  id: number;
  num: number;
  cue: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  z: number;
  vz: number;
  r: number;
  asleep: boolean;
  rest: number;
};

export type Geometry = {
  w: number;
  h: number;
  r: number;
  cx: number;
  apexY: number;
  cueY: number;
};

export const GRAVITY = 2400;
const FLOOR_E = 0.42;
const WALL_E = 0.5;
const BALL_E = 0.45;
const FRICTION = 1.9;
const SPEED_CAP = 2400;
const SUBSTEPS = 3;

export function createBalls(ids: number[]): Ball[] {
  return ids.map((id, i) => ({
    id,
    num: i + 1,
    cue: i === ids.length - 1,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    z: 0,
    vz: 0,
    r: 0,
    asleep: true,
    rest: 0,
  }));
}

// A triangle rack pointing at the cue: row 1 is the apex ball nearest the
// striker, each following row sits one row height further up the table.
export function rackPositions(
  count: number,
  r: number,
  cx: number,
  apexY: number,
) {
  const gap = r * 2 + 1.5;
  const rowH = gap * 0.87;
  const pts: { x: number; y: number }[] = [];
  for (let row = 1; pts.length < count; row++) {
    for (let j = 0; j < row && pts.length < count; j++) {
      pts.push({
        x: cx + (j - (row - 1) / 2) * gap,
        y: apexY - (row - 1) * rowH,
      });
    }
  }
  return pts;
}

// Park every ball: the racked ones in the triangle, the cue ball on the head
// spot. Everything falls asleep so the table is calm before the strike.
export function rack(balls: Ball[], g: Geometry): void {
  const pts = rackPositions(
    balls.reduce((n, b) => n + (b.cue ? 0 : 1), 0),
    g.r,
    g.cx,
    g.apexY,
  );
  let k = 0;
  for (const b of balls) {
    b.r = g.r;
    b.vx = 0;
    b.vy = 0;
    b.z = 0;
    b.vz = 0;
    b.asleep = true;
    b.rest = 0;
    if (b.cue) {
      b.x = g.cx;
      b.y = g.cueY;
      continue;
    }
    const p = pts[k++];
    b.x = p.x;
    b.y = p.y;
  }
}

// The break: every racked ball pops up (vz) and is flung radially away from
// the impact point, harder with more cue power. `random` is injectable so
// tests stay deterministic.
export function breakRack(
  balls: Ball[],
  impact: { x: number; y: number },
  power: number,
  random: () => number = Math.random,
): void {
  for (const b of balls) {
    if (b.cue) continue;
    const dx = b.x - impact.x;
    const dy = b.y - impact.y;
    const d = Math.hypot(dx, dy) || 1;
    const push = (420 + power * 640) * (0.55 + random() * 0.9);
    b.vx = (dx / d) * push + (random() - 0.5) * 180;
    b.vy = (dy / d) * push + (random() - 0.5) * 180;
    b.vz = 560 + random() * 840 + power * 300;
    b.asleep = false;
    b.rest = 0;
  }
}

// After the smash the cue ball squirts back against its incoming direction
// (ix, iy is the unit vector it travelled along), with a random sideways kick.
export function deflectCue(
  cue: Ball,
  ix: number,
  iy: number,
  random: () => number = Math.random,
): void {
  const back = 240 + random() * 380;
  cue.vx = -ix * back + (random() - 0.5) * 300;
  cue.vy = -iy * back + (random() - 0.5) * 300;
  cue.asleep = false;
  cue.rest = 0;
}

export function simulate(balls: Ball[], g: Geometry, dt: number): void {
  const h = dt / SUBSTEPS;
  for (let s = 0; s < SUBSTEPS; s++) {
    for (const b of balls) {
      if (b.asleep) continue;
      // Only a landing loses energy to a bounce. Rolling friction is time-based.
      if (b.z > 0 || b.vz !== 0) {
        b.vz -= GRAVITY * h;
        b.z += b.vz * h;
        if (b.z <= 0) {
          b.z = 0;
          if (b.vz < 0) {
            b.vz = -b.vz * FLOOR_E;
            b.vx *= 0.78;
            b.vy *= 0.78;
            if (b.vz < 46) b.vz = 0;
          }
        }
      }
      b.x += b.vx * h;
      b.y += b.vy * h;
      if (b.z === 0) {
        const damp = Math.exp(-FRICTION * h);
        b.vx *= damp;
        b.vy *= damp;
      }
      const speed = Math.hypot(b.vx, b.vy);
      if (speed > SPEED_CAP) {
        const k = SPEED_CAP / speed;
        b.vx *= k;
        b.vy *= k;
      }
      // Rails: no pockets in russian billiards, balls stay on the table.
      if (b.x < b.r) {
        b.x = b.r;
        if (b.vx < 0) b.vx = -b.vx * WALL_E;
      } else if (b.x > g.w - b.r) {
        b.x = g.w - b.r;
        if (b.vx > 0) b.vx = -b.vx * WALL_E;
      }
      if (b.y < b.r) {
        b.y = b.r;
        if (b.vy < 0) b.vy = -b.vy * WALL_E;
      } else if (b.y > g.h - b.r) {
        b.y = g.h - b.r;
        if (b.vy > 0) b.vy = -b.vy * WALL_E;
      }
      if (b.z === 0 && Math.hypot(b.vx, b.vy) < 16) {
        b.rest += h;
        if (b.rest > 0.3) {
          b.asleep = true;
          b.vx = 0;
          b.vy = 0;
          b.rest = 0;
        }
      } else {
        b.rest = 0;
      }
    }
    for (let i = 0; i < balls.length; i++) {
      for (let j = i + 1; j < balls.length; j++) {
        const a = balls[i];
        const b = balls[j];
        // Balls at clearly different heights pass under/over each other.
        if (Math.abs(a.z - b.z) > a.r) continue;
        const dx0 = b.x - a.x;
        const dy0 = b.y - a.y;
        const d20 = dx0 * dx0 + dy0 * dy0;
        if (a.asleep && b.asleep) {
          // A resting pile must not keep balls overlapped — real bullets
          // never share space, and a covered ball is an untappable one.
          // Separate quietly: no impulses, no waking.
          const min0 = a.r + b.r;
          if (d20 >= min0 * min0 || d20 < 1e-9) continue;
          const d0 = Math.sqrt(d20);
          const push0 = (min0 - d0) / 2;
          a.x -= (dx0 / d0) * push0;
          a.y -= (dy0 / d0) * push0;
          b.x += (dx0 / d0) * push0;
          b.y += (dy0 / d0) * push0;
          for (const p of [a, b]) {
            p.x = Math.min(Math.max(p.x, p.r), g.w - p.r);
            p.y = Math.min(Math.max(p.y, p.r), g.h - p.r);
          }
          continue;
        }
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const min = a.r + b.r;
        const d2 = dx * dx + dy * dy;
        if (d2 >= min * min || d2 < 1e-9) continue;
        const d = Math.sqrt(d2);
        const nx = dx / d;
        const ny = dy / d;
        const overlap = (min - d) / 2;
        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;
        const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (vn < 0) {
          const imp = (-(1 + BALL_E) * vn) / 2;
          a.vx -= imp * nx;
          a.vy -= imp * ny;
          b.vx += imp * nx;
          b.vy += imp * ny;
          a.asleep = false;
          b.asleep = false;
          a.rest = 0;
          b.rest = 0;
        }
      }
    }
  }
}
