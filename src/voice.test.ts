import { expect, it } from "vitest";
import { advance as gymAdvance, createRun as gymRun, tap } from "./gym/run";
import { advance, createRun, duration } from "./slope/run";
import { gymVoice, type Line, slopeVoice } from "./voice";

it("the slope tells the whole story and keeps reactions out of its way", () => {
  const r = createRun();
  const spoken: { line: Line; at: number }[] = [];
  const voice = slopeVoice((line) => {
    spoken.push({ line, at: r.time });
    return 2;
  });
  for (let i = 0; i < duration * 60; i++) {
    // Chase every drink.
    const next = r.items.find((x) => x.z < 0 && x.kind === "beer");
    if (next) r.target = next.x;
    advance(r, 1 / 60, (kind) => voice.event(kind, r));
    voice.update(r.time);
  }
  const main = ["start", "courier", "lift", "shift", "bar", "camera", "brake"];
  const lines = spoken.map((x) => x.line as string);
  expect(lines.filter((x) => main.includes(x))).toEqual(main);
  const extras = lines.filter((x) => !main.includes(x));
  expect(extras.length).toBeGreaterThan(0);
  expect(extras.length).toBeLessThanOrEqual(4);
  expect(new Set(lines).size).toBe(lines.length);
  for (let i = 1; i < spoken.length; i++)
    expect(spoken[i].at).toBeGreaterThanOrEqual(spoken[i - 1].at + 2);
});
it("retries a story line until its file is ready, then resets on a new run", () => {
  let ready = false;
  const spoken: Line[] = [];
  const voice = slopeVoice((line) => {
    if (!ready) return 0;
    spoken.push(line);
    return 1;
  });
  voice.update(0.5);
  ready = true;
  voice.update(0.7);
  voice.update(0.8);
  expect(spoken).toEqual(["start"]);
  voice.update(0);
  voice.update(0.6);
  expect(spoken).toEqual(["start", "start"]);
});
it("the gym follows the script through to the result", () => {
  const r = gymRun();
  const spoken: Line[] = [];
  const voice = gymVoice(
    (line) => {
      spoken.push(line);
      return 1;
    },
    () => false,
  );
  voice.start(false);
  for (let i = 0; i < 60 * 90 && !r.done; i++) {
    if (i % 12 === 0 && !r.rest && !r.ending) {
      tap(r);
      voice.tap(r);
    }
    gymAdvance(r, 1 / 60, (kind) => voice.event(kind, r));
  }
  voice.result();
  expect(spoken).toEqual([
    "gym-start",
    "gym-20",
    "gym-40",
    "gym-60",
    "gym-80",
    "gym-nazar",
    "gym-100",
    "gym-strain",
    "gym-crush",
    "gym-result",
  ]);
});
it("limits gym reactions and never talks over a story line", () => {
  const spoken: Line[] = [];
  let busy = true;
  const voice = gymVoice(
    (line) => {
      spoken.push(line);
      return 1;
    },
    () => busy,
  );
  const r = { ...gymRun(), fails: 1, beers: 1 };
  voice.event("fail", r);
  expect(spoken).toEqual([]);
  busy = false;
  voice.event("fail", r);
  voice.beer(r);
  voice.beer({ ...r, beers: 2 });
  expect(spoken).toEqual(["gym-fail", "gym-beer"]);
});
it("brags once at 100 kg and holds the doubts until he has finished", () => {
  const spoken: Line[] = [];
  let busy = false;
  const voice = gymVoice(
    (line) => {
      spoken.push(line);
      return 1;
    },
    () => busy,
  );
  const r = { ...gymRun(), weight: 4, fails: 1 };
  voice.event("load", r);
  busy = true;
  voice.tap(r);
  expect(spoken).toEqual(["gym-nazar"]);
  busy = false;
  voice.tap(r);
  voice.event("fail", r);
  voice.event("load", r);
  voice.tap(r);
  expect(spoken).toEqual(["gym-nazar", "gym-100"]);
});
