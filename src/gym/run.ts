// Jim wants to bench 100 kg. Tap to press the bar, chug the beer that keeps
// appearing for a protein boost, and do not let the bar touch his chest.
export const weights = [20, 40, 60, 80, 100] as const;
export const goalIndex = weights.length - 1;

const TAP = 0.12;
const BOOST_TIME = 5;
const BOOST_POWER = 2.2;
const BEER_FIRST = 4.5;
const BEER_LIFE = 3.2;

export const repLines = [
  "Легко! Даниил разогрелся",
  "Зал ахнул! Дальше тяжелее",
  "Судьи: 10 из 10",
  "Мощь! Протеин от JIM работает",
  "Ещё! Даниил на кураже",
];
export const failLines = [
  "Даниила прижало! Штанга упала",
  "Страховка опоздала! Откат",
  "Гравитация: 1 — Даниил: 0",
  "Пива маловато для такого веса",
];

export type EventKind = "rep" | "fail" | "win" | "beer-gone";

export function createRun() {
  return {
    time: 0,
    weight: 0,
    progress: 0.22,
    boost: 0,
    beers: 0,
    fails: 0,
    reps: 0,
    nextBeer: BEER_FIRST,
    beerUntil: 0,
    beerSide: 1 as 1 | -1,
    message: "",
    until: 0,
    shake: 0,
    flash: 0,
    grace: 0,
    won: false,
  };
}
export type Run = ReturnType<typeof createRun>;

export function beerUp(r: Run) {
  return r.beerUntil > r.time;
}

// One press of the bar. Beer-boosted taps count more than twice.
export function tap(r: Run) {
  if (r.won) return;
  r.progress = Math.min(1, r.progress + TAP * (r.boost > 0 ? BOOST_POWER : 1));
}

// Chug the floating beer while it is still there.
export function drink(r: Run) {
  if (!beerUp(r) || r.won) return false;
  r.beerUntil = 0;
  r.nextBeer = r.time + 6 + (r.beers % 2);
  r.beers++;
  r.boost = BOOST_TIME;
  r.message = "Протеин от JIM! Сила x2";
  r.until = r.time + 1.6;
  return true;
}

export function advance(r: Run, dt: number, event: (kind: EventKind) => void) {
  if (r.won) return;
  r.time = Math.min(600, r.time + dt);
  r.boost = Math.max(0, r.boost - dt);
  r.shake = Math.max(0, r.shake - dt * 2.2);
  r.flash = Math.max(0, r.flash - dt);
  r.grace = Math.max(0, r.grace - dt);
  if (!beerUp(r)) {
    if (r.beerUntil > 0) {
      r.beerUntil = 0;
      r.nextBeer = r.time + 6 + (r.beers % 2);
      event("beer-gone");
    } else if (r.time >= r.nextBeer) {
      r.beerSide = r.beerSide === 1 ? -1 : 1;
      r.beerUntil = r.time + BEER_LIFE;
      r.message = "Держи моё пиво! Тапни по бутылке";
      r.until = r.time + 2.2;
    }
  }
  if (r.progress >= 1) {
    r.reps++;
    r.flash = 0.45;
    if (r.weight >= goalIndex) {
      r.won = true;
      event("win");
      return;
    }
    r.weight++;
    r.progress = 0.3;
    r.message = repLines[r.reps % repLines.length];
    r.until = r.time + 1.4;
    event("rep");
  } else if (r.progress <= 0.02 && r.grace <= 0) {
    r.fails++;
    r.weight = Math.max(0, r.weight - 1);
    r.progress = 0.35;
    r.grace = 1.4;
    r.shake = 1;
    r.message = failLines[r.fails % failLines.length];
    r.until = r.time + 1.6;
    event("fail");
  } else {
    // The bar sinks only while a rep is neither locked out nor failed.
    r.progress = Math.max(0, r.progress - (0.22 + r.weight * 0.085) * dt);
  }
}

export function prompt(r: Run) {
  if (r.won) return "";
  if (r.time < 3.5) return "Тапай по экрану — жми штангу вверх!";
  if (r.weight >= goalIndex) return "ФИНАЛ • 100 КГ • Даниил, дыши!";
  if (r.boost > 0) return `Протеин от JIM • сила x2 • ${Math.ceil(r.boost)} с`;
  return r.time < r.until ? r.message : "";
}
