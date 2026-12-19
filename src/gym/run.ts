export const weights = [20, 40, 60, 80, 100] as const;
export const goalIndex = weights.length - 1;
export const quips = [
  "Гриф тоже считается.",
  "Да я так пакеты ношу.",
  "Пацаны, вы снимаете?",
  "Добавь ещё двадцатку.",
];
export type EventKind = "rep" | "fail" | "crush" | "strain" | "load";
export function createRun() {
  return {
    time: 0,
    weight: 0,
    progress: 0.1,
    effort: 0,
    rest: 0,
    boost: 0,
    beers: 0,
    fails: 0,
    taps: 0,
    shake: 0,
    beerUntil: 0,
    nextBeer: 6.7,
    failed: false,
    ending: 0,
    done: false,
    time80: 0,
  };
}
export type Run = ReturnType<typeof createRun>;
export function beerUp(r: Run) {
  return r.beerUntil > r.time && !r.rest && !r.ending;
}
export function tap(r: Run) {
  if (r.rest || r.ending || r.done) return;
  r.taps++;
  r.effort = Math.min(1, r.effort + (r.boost ? 0.64 : 0.32));
}
export function drink(r: Run) {
  if (!beerUp(r)) return false;
  r.beerUntil = 0;
  r.nextBeer = r.time + 9;
  r.beers++;
  r.boost = 4;
  r.effort = 1;
  return true;
}
// dt is subdivided by the caller. Taps refill effort instead of jumping the bar.
export function advance(r: Run, dt: number, event: (kind: EventKind) => void) {
  if (r.done) return;
  r.time += dt;
  r.shake = Math.max(0, r.shake - dt * 2.9);
  if (r.ending) {
    const prev = r.ending;
    r.ending += dt;
    const drop = Math.min(1, Math.max(0, (r.ending - 1.6) / 0.33));
    r.progress = 0.94 * (1 - drop * drop);
    if (prev < 1.93 && r.ending >= 1.93) {
      event("crush");
      r.shake = 1;
    }
    if (r.ending >= 4.1) r.done = true;
    return;
  }
  if (r.rest) {
    r.rest = Math.max(0, r.rest - dt);
    if (!r.rest) {
      if (!r.failed) r.weight++;
      r.progress = 0.1;
      r.effort = 0;
      r.taps = 0;
      r.failed = false;
      event("load");
    }
    return;
  }
  r.boost = Math.max(0, r.boost - dt);
  if (r.time >= r.nextBeer && !r.boost) {
    r.beerUntil = r.time + 3.6;
    r.nextBeer = r.time + 9;
  }
  r.effort = Math.max(0, r.effort - dt * (0.59 + r.weight * 0.076));
  // A full effort takes about five seconds per weight. Beer helps slower players.
  if (!r.taps) return;
  const speed = (0.225 - r.weight * 0.013) * (r.boost ? 1.22 : 1);
  r.progress = Math.max(
    0,
    Math.min(
      1,
      r.progress +
        dt * (r.effort ? speed * Math.min(1, r.effort * 1.65) : -0.145),
    ),
  );
  if (r.weight === goalIndex && r.progress >= 0.94) {
    r.progress = 0.94;
    r.ending = dt;
    r.boost = 0;
    r.beerUntil = 0;
    event("strain");
  } else if (r.progress >= 1) {
    if (r.weight === goalIndex - 1) r.time80 = Math.round(r.time * 10) / 10;
    r.rest = 2;
    r.beerUntil = 0;
    r.boost = 0;
    event("rep");
  } else if (r.progress === 0) {
    r.fails++;
    r.failed = true;
    r.rest = 1.6;
    r.shake = 0.7;
    r.beerUntil = 0;
    r.boost = 0;
    event("fail");
  }
}
