import type { Kind } from "./world";

export const duration = 90;
export const lanes = [
  0, -2, 2, 0, 3, -3, -1, 2, -3, 1, 0, 3, -2, 2, -1, 3, 0, -2, 2, 0, -3, 1, 3,
  0, -2, 1, 0, 3, -1, 0,
];
const wall = [-3, -1, 1, 3];
// Skiers that follow each row of pickups. A wall can only be jumped.
const traffic: Record<number, number[]> = {
  1: [2],
  3: [-2, 2],
  5: [0],
  7: wall,
  9: [-1, 2.5],
  10: [1],
  12: [-3, 0],
  13: [-2, 2],
  14: [0],
  17: wall,
  18: [2],
  20: [-2, 1],
  22: [-3, 0, 3],
  23: [-1, 1],
  24: [0],
  26: wall,
  27: [-2, 2],
  28: [0],
};
const skierSpeed = 2.4;
const airtime = 0.95;
/** How high the board must be to pass over; a tree is always too tall. */
const clearance: Partial<Record<Kind, number>> = { rock: 0.9, skier: 1.15 };
export type Item = {
  kind: Kind;
  z: number;
  x: number;
  /** Skiers weave around their home lane until somebody knocks them down. */
  home?: number;
  sway?: number;
  look?: number;
  down?: boolean;
};
export type Move = "spin" | "flip" | "switch";
export type Cue = Kind | "land" | "switch" | "wall";
export function createRun() {
  return {
    time: 0,
    x: 0,
    target: 0,
    turn: 0,
    meters: 0,
    speed: 0,
    beers: 0,
    drinks: 0,
    lastSip: -2,
    stumble: 0,
    hits: 0,
    boost: 0,
    guard: 0,
    impact: 0,
    next: 0,
    wave: 0,
    /** Progress through the current jump, 0 on the snow. */
    jump: 0,
    air: 0,
    move: "spin" as "spin" | "flip",
    side: 1,
    grab: false,
    cleared: false,
    spoiled: false,
    fakie: false,
    stance: 0,
    tricks: 0,
    items: [] as Item[],
    message: "",
    until: 0,
  };
}
export type Run = ReturnType<typeof createRun>;
/** Any move made in the air becomes a grab. Returns whether it counted. */
export function trick(r: Run, move: Move) {
  if (r.time < 1 || r.time > 79) return false;
  if (r.jump > 0) {
    if (r.grab || r.jump > 0.75) return false;
    r.grab = true;
    return true;
  }
  if (move === "switch") {
    r.fakie = !r.fakie;
    r.message = r.fakie ? "Switch!" : "Обратно!";
    r.until = r.time + 1;
    return true;
  }
  r.jump = 0.001;
  r.move = move;
  r.side = r.turn < 0 ? 1 : -1;
  r.grab = r.cleared = r.spoiled = false;
  return true;
}
function land(r: Run, event: (cue: Cue) => void) {
  r.jump = 0;
  event("land");
  if (r.spoiled) return;
  r.tricks++;
  r.message = r.move === "spin" ? "360°" : "Сальто";
  if (r.grab) r.message += " + грэб";
  if (r.cleared) {
    r.beers++;
    r.message += " +0,5 л";
  }
  r.until = r.time + 1.4;
}
export function advance(r: Run, dt: number, event: (cue: Cue) => void) {
  r.time = Math.min(duration, r.time + dt);
  const t = r.time;
  r.boost = Math.max(0, r.boost - dt);
  r.guard = Math.max(0, r.guard - dt);
  r.impact = Math.max(0, r.impact - dt);
  r.speed =
    t < 4
      ? t * 2.6
      : t < 83
        ? 10.4 +
          t * 0.034 +
          (t >= 50 && t < 57 ? 4 : 0) +
          (r.boost > 0 ? 5 : 0) -
          (r.impact > 0 ? 5 : 0)
        : t < 87
          ? 14
          : 0;
  // Stretch the apex of the last jump without changing the speedometer.
  const phase = Math.min(1, Math.max(0, (t - 83) / 4));
  const dz = dt * r.speed * (1 - 0.88 * Math.sin(Math.PI * phase) ** 2);
  r.meters += dz;
  if (t > 79) {
    r.target = 0;
    r.fakie = false;
  }
  if (r.jump > 0) {
    r.jump += dt / airtime;
    if (r.jump >= 1) land(r, event);
  }
  r.air = 8.8 * r.jump * (1 - r.jump);
  r.stance += (Number(r.fakie) - r.stance) * (1 - Math.exp(-dt * 9));
  const dx = r.target - r.x;
  r.turn +=
    (Math.min(1, Math.max(-1, dx * 0.9)) - r.turn) * (1 - Math.exp(-dt * 9));
  r.x +=
    Math.sign(dx) * Math.min(Math.abs(dx) * (1 - Math.exp(-dt * 6)), dt * 6);
  if (r.next < lanes.length && t >= 3 + 2.42 * r.next) {
    const i = r.next++,
      x = lanes[i];
    const kind =
      i === 6 || i === 21 ? "shot" : i === 4 || i === 16 ? "pickle" : "beer";
    r.items.push({ kind, x, z: -39 });
    if (i > 2 && i % 3 !== 0)
      r.items.push({
        kind: i % 2 ? "rock" : "tree",
        z: -39,
        x: x > 0 ? x - 3 : x + 3,
      });
  }
  // Skiers are slower, so this delay brings them in between two rows.
  if (r.wave < r.next && t >= 3.35 + 2.42 * r.wave) {
    const i = r.wave++,
      group = traffic[i] ?? [];
    for (const [n, home] of group.entries())
      r.items.push({
        kind: "skier",
        z: -39,
        x: home,
        home,
        sway: group.length > 2 ? 0 : 0.5,
        look: i + n,
      });
    if (group === wall) event("wall");
    if (group === wall && !r.tricks) {
      r.message = "Двойной тап!";
      r.until = t + 2.8;
    }
  }
  for (const item of r.items) {
    const before = item.z;
    item.z += dz;
    if (item.home !== undefined && !item.down) {
      item.z -= dt * skierSpeed;
      item.x = item.home + (item.sway ?? 0) * Math.sin(t * 2 + item.home);
    }
    if (before >= 0 || item.z < 0 || Math.abs(r.x - item.x) > 1.04) continue;
    const kind = item.kind;
    const hazard = kind === "rock" || kind === "tree" || kind === "skier";
    if (r.air > (clearance[kind] ?? (hazard ? Infinity : 1.1))) {
      if (kind === "skier") r.cleared = true;
      continue;
    }
    if (kind === "skier") {
      // Neighbours in a wall count as one crash.
      if (r.impact > 0) continue;
      item.down = true;
    } else item.z = 12;
    if (hazard && r.guard <= 0) r.spoiled = true;
    r.until = t + 1.25;
    if (kind === "beer") {
      r.beers++;
      r.drinks++;
      r.lastSip = t;
      r.message = "+0,5 л";
    } else if (kind === "shot") {
      r.boost = 3;
      r.message = "⚡";
    } else if (kind === "pickle") {
      r.guard = 7;
      r.message = "🛡️";
    } else if (r.guard > 0) {
      r.message = "🛡️";
    } else {
      r.hits++;
      r.stumble = kind === "tree" ? 1 : -1;
      r.impact = 0.65;
      r.message = r.beers ? "−0,5 л" : "💥";
      r.beers = Math.max(0, r.beers - 1);
    }
    event(kind);
  }
  r.items = r.items.filter((item) => item.z < 7);
}
export const liters = (beers: number) =>
  `${(beers / 2).toLocaleString("ru-RU")} л`;
