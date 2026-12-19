import type { Run as GymRun } from "./gym/run";
import { goalIndex } from "./gym/run";
import { mediaUrl } from "./mediaUrl";
import type { Cue, Run as SlopeRun } from "./slope/run";

export const slopeLines = [
  "start",
  "courier",
  "lift",
  "shift",
  "bar",
  "camera",
  "brake",
  "first",
  "fourth",
  "eighth",
  "refill",
  "shot",
  "guard",
  "tree",
  "rock",
  "skier",
  "wall",
  "over",
  "spin",
  "flip",
  "grab",
  "switch",
] as const;
export const gymLines = [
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
  "gym-beer",
  "gym-beer-two",
  "gym-fail",
  "gym-fail-two",
  "gym-retry",
] as const;
export type Line = (typeof slopeLines)[number] | (typeof gymLines)[number];
/** Starts a line and returns its length in seconds, or 0 if it is not loaded. */
export type Say = (line: Line) => number;

const files = new Map<Line, Promise<ArrayBuffer | null>>();
/** Fetch while the intro is on screen, so the first line is ready on time. */
export function preloadVoice(lines: readonly Line[]) {
  for (const line of lines) {
    if (files.has(line)) continue;
    const file = fetch(mediaUrl(`voice/${line}.mp3`))
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .catch(() => null)
      .then((data) => {
        if (!data) files.delete(line);
        return data;
      });
    files.set(line, file);
  }
}

/** Plays one line at a time. Suspending the context pauses the voice too. */
export function voicePlayer(ctx: AudioContext, lines: readonly Line[]) {
  const buffers = new Map<Line, AudioBuffer>();
  let current: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
  let ends = 0;
  preloadVoice(lines);
  for (const line of lines) {
    void files.get(line)?.then(async (data) => {
      // decodeAudioData detaches its input, so keep the cached copy intact.
      if (!data || ctx.state === "closed") return;
      try {
        buffers.set(line, await ctx.decodeAudioData(data.slice(0)));
      } catch {
        /* The game still works without this line. */
      }
    });
  }
  function stop() {
    if (!current) return;
    const { src, gain } = current;
    gain.gain.setTargetAtTime(0, ctx.currentTime, 0.015);
    src.stop(ctx.currentTime + 0.08);
    current = null;
    ends = 0;
  }
  return {
    stop,
    busy: () => ctx.currentTime < ends,
    say(line: Line) {
      const buffer = buffers.get(line);
      if (!buffer) return 0;
      stop();
      const src = ctx.createBufferSource(),
        gain = ctx.createGain();
      src.buffer = buffer;
      src.connect(gain).connect(ctx.destination);
      src.start();
      current = { src, gain };
      ends = ctx.currentTime + buffer.duration;
      return buffer.duration;
    },
  };
}

const cues: [number, Line][] = [
  [0.5, "start"],
  [32.5, "courier"],
  [40, "lift"],
  [54, "shift"],
  [65, "bar"],
  [80, "camera"],
  [84.5, "brake"],
];
const longest = 2.3;
/** Timed story lines, plus at most six reactions that fit between them. */
export function slopeVoice(say: Say) {
  let previous = 0,
    ended = -3,
    extras = 0;
  const said = new Set<Line>();
  return {
    update(t: number) {
      if (t < previous) {
        ended = -3;
        extras = 0;
        said.clear();
      }
      previous = t;
      for (const [at, line] of cues) {
        // Retry briefly in case the file is still decoding.
        if (t < at || t > at + 0.8 || said.has(line)) continue;
        const length = say(line);
        if (!length) continue;
        said.add(line);
        ended = t + length;
      }
    },
    event(kind: Cue, r: SlopeRun) {
      const t = r.time;
      let line: Line | undefined;
      if (kind === "beer") {
        if (r.drinks === 1) line = "first";
        else if (r.drinks === 4) line = "fourth";
        else if (r.drinks === 8) line = "eighth";
        else if (r.drinks === 9 && said.has("eighth")) line = "refill";
      } else if (kind === "shot") line = "shot";
      else if (kind === "tree" || kind === "rock" || kind === "skier") {
        if (r.guard > 0) line = "guard";
        else if (kind !== "rock") line = kind;
        else if (r.message.startsWith("−")) line = "rock";
      } else if (kind === "land") {
        // Prefer the rarest part of the trick that he has not mentioned yet.
        if (r.spoiled) return;
        const parts: Line[] = [r.move];
        if (r.grab) parts.unshift("grab");
        if (r.cleared) parts.unshift("over");
        line = parts.find((part) => !said.has(part));
      } else if (kind === "wall" || kind === "switch") line = kind;
      if (!line || said.has(line) || extras >= 6 || t > 76) return;
      if (t < ended + (line === "refill" ? 0.5 : 3)) return;
      const next = cues.find(([at]) => at > t)?.[0] ?? 0;
      if (t + longest + 3 > next) return;
      const length = say(line);
      if (!length) return;
      said.add(line);
      extras++;
      ended = t + length;
    },
  };
}

const reps: Line[] = ["gym-20", "gym-40", "gym-60", "gym-80"];
/** Story lines interrupt; beer and fail reactions only fill silence. */
export function gymVoice(say: Say, busy: () => boolean) {
  let extras = 0,
    final = false,
    hundred = false;
  function extra(line: Line | undefined) {
    if (line && extras < 2 && !final && !busy() && say(line)) extras++;
  }
  return {
    start(retry: boolean) {
      extras = 0;
      final = false;
      hundred = false;
      return say(retry ? "gym-retry" : "gym-start");
    },
    tap(r: GymRun) {
      // He finishes bragging first; the next tap after that brings the doubts.
      if (r.weight !== goalIndex || hundred || busy()) return;
      hundred = true;
      say("gym-100");
    },
    beer(r: GymRun) {
      extra((["gym-beer", "gym-beer-two"] as const)[r.beers - 1]);
    },
    event(kind: string, r: GymRun) {
      if (kind === "rep") say(reps[r.weight]);
      else if (kind === "load" && r.weight === goalIndex && !final) {
        final = true;
        say("gym-nazar");
      } else if (kind === "fail")
        extra((["gym-fail", "gym-fail-two"] as const)[r.fails - 1]);
      else if (kind === "strain") say("gym-strain");
      else if (kind === "crush") say("gym-crush");
    },
    result() {
      say("gym-result");
    },
  };
}
