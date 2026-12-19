import type { Kind } from "./world";

export const duration = 90;
export const lanes = [
  0, -2, 2, 0, 3, -3, -1, 2, -3, 1, 0, 3, -2, 2, -1, 3, 0, -2, 2, 0, -3, 1, 3,
  0, -2, 1, 0, 3, -1, 0,
];
export type Item = { kind: Kind; z: number; x: number };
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
    items: [] as Item[],
    message: "",
    until: 0,
  };
}
export type Run = ReturnType<typeof createRun>;
export function advance(r: Run, dt: number, event: (kind: Kind) => void) {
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
  if (t > 79) r.target = 0;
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
  for (const item of r.items) {
    const before = item.z;
    item.z += dz;
    if (before >= 0 || item.z < 0 || Math.abs(r.x - item.x) > 1.04) continue;
    const kind = item.kind;
    item.z = 12;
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
