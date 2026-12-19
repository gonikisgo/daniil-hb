export const width = 340;
export const pockets = (h: number) =>
  [0, h / 2, h].flatMap((y) => [
    { x: 0, y },
    { x: width, y },
  ]);
export function rack(h: number) {
  const r = Math.min(25, h * 0.049);
  const balls = [];
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col <= row; col++) {
      balls.push({
        x: 170 + (col - row / 2) * (2 * r + 0.35),
        y: h * 0.53 - row * (2 * r + 0.35) * Math.sqrt(0.75),
        vx: 0,
        vy: 0,
        sunk: false,
        spin: 0,
      });
    }
  }
  balls.push({ x: 170, y: h * 0.76, vx: 0, vy: 0, sunk: false, spin: 0 });
  return { balls, h, r, hit: false, angle: 0, power: 0 };
}
export type Table = ReturnType<typeof rack>;
export function shoot(t: Table) {
  const cue = t.balls[15];
  const speed = 320 + 1250 * t.power;
  cue.vx = Math.sin(t.angle) * speed;
  cue.vy = -Math.cos(t.angle) * speed;
}
function nearPocket(x: number, y: number, h: number, r: number) {
  const edge = Math.min(x, width - x);
  return (
    (edge <= r && Math.abs(y - h / 2) < r * 0.93) ||
    (edge <= r * 1.25 && Math.min(y, h - y) <= r * 1.25)
  );
}
// Integrate on the cloth in short steps to keep fast shots from tunneling.
export function step(t: Table, dt: number) {
  const { r, h, balls } = t;
  let impact = 0;
  for (const a of balls) {
    if (a.sunk) continue;
    const speed = Math.hypot(a.vx, a.vy);
    if (!speed) continue;
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.spin += ((speed * dt) / r) * Math.sign(a.vx || a.vy);
    const drag = Math.max(0, 1 - dt * (0.76 + 113 / speed));
    a.vx *= drag;
    a.vy *= drag;
    if (nearPocket(a.x, a.y, h, r)) {
      a.sunk = true;
      a.vx = a.vy = 0;
      continue;
    }
    if (a.x < r || a.x > width - r) {
      a.x = Math.max(r, Math.min(width - r, a.x));
      impact = Math.max(impact, Math.abs(a.vx));
      a.vx *= -0.79;
    }
    if (a.y < r || a.y > h - r) {
      a.y = Math.max(r, Math.min(h - r, a.y));
      impact = Math.max(impact, Math.abs(a.vy));
      a.vy *= -0.79;
    }
  }
  for (let i = 0; i < balls.length; i++) {
    const a = balls[i];
    if (a.sunk) continue;
    for (let j = i + 1; j < balls.length; j++) {
      const b = balls[j];
      if (b.sunk) continue;
      const dx = b.x - a.x,
        dy = b.y - a.y;
      if (dx * dx + dy * dy >= 4 * r * r) continue;
      const d = Math.hypot(dx, dy) || 0.001,
        nx = dx / d,
        ny = dy / d;
      const overlap = (2 * r - d) * 0.5;
      a.x -= nx * overlap;
      a.y -= ny * overlap;
      b.x += nx * overlap;
      b.y += ny * overlap;
      const approach = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (approach <= 0) continue;
      if (j === 15) t.hit = true;
      impact = Math.max(impact, approach);
      const impulse = approach * 0.975;
      a.vx -= impulse * nx;
      a.vy -= impulse * ny;
      b.vx += impulse * nx;
      b.vy += impulse * ny;
    }
  }
  return impact;
}
// Follow the same cushions and object radii as the shot, through one bank.
export function guide(t: Table) {
  const { balls, r, h, angle } = t;
  let { x, y } = balls[15];
  let dx = Math.sin(angle),
    dy = -Math.cos(angle);
  const points = [{ x: x + dx * r, y: y + dy * r }];
  for (let i = 0; i < 2; i++) {
    let distance = Math.min(
      dx > 0 ? (width - r - x) / dx : dx < 0 ? (r - x) / dx : Infinity,
      dy > 0 ? (h - r - y) / dy : (r - y) / dy,
    );
    let contact = false;
    for (const b of balls.slice(0, 15)) {
      const u = b.x - x,
        v = b.y - y,
        along = u * dx + v * dy,
        disc = 4 * r * r - (u * dy - v * dx) ** 2;
      if (disc < 0 || along <= 0) continue;
      const hit = along - Math.sqrt(disc);
      if (hit < distance) {
        distance = hit;
        contact = true;
      }
    }
    x += dx * distance;
    y += dy * distance;
    points.push({ x, y });
    if (contact || nearPocket(x, y, h, r)) break;
    if (x <= r + 0.01 || x >= width - r - 0.01) dx *= -0.79;
    else dy *= -0.79;
    const len = Math.hypot(dx, dy);
    dx /= len;
    dy /= len;
  }
  return points;
}
