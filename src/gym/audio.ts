import { gymLines, gymVoice, type Line, voicePlayer } from "../voice";
import type { EventKind, Run } from "./run";

export function gymSound() {
  const ctx = new AudioContext();
  const player = voicePlayer(ctx, gymLines);
  // While muted the context is suspended: skip lines instead of piling them up.
  let live = true;
  const voice = gymVoice(
    (line: Line) => (live ? player.say(line) : 0),
    player.busy,
  );
  function ping(
    hz: number,
    len: number,
    delay = 0,
    end = hz,
    type: OscillatorType = "triangle",
    vol = 0.13,
  ) {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain(),
      t = ctx.currentTime + delay;
    osc.type = type;
    osc.frequency.setValueAtTime(hz, t);
    osc.frequency.exponentialRampToValueAtTime(end, t + len);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + len);
  }
  return {
    start(retry: boolean) {
      player.stop();
      // The first line may still be decoding right after the page opens.
      let tries = 0;
      const attempt = () => {
        if (!live || ctx.state === "closed" || player.busy()) return;
        if (!voice.start(retry) && tries++ < 20) setTimeout(attempt, 100);
      };
      attempt();
    },
    result() {
      voice.result();
    },
    tap(r: Run) {
      voice.tap(r);
      ping(115, 0.08, 0, 50, "sine", 0.09);
    },
    rep() {
      ping(620, 0.11);
      ping(930, 0.17, 0.09);
    },
    beer(r: Run) {
      voice.beer(r);
      // Glug, glug, fizz.
      ping(480, 0.09, 0, 240, "sine", 0.16);
      ping(400, 0.09, 0.11, 200, "sine", 0.16);
      ping(330, 0.1, 0.22, 165, "sine", 0.16);
      ping(1500, 0.3, 0.3, 2400, "triangle", 0.04);
    },
    fail() {
      ping(170, 0.5, 0, 42, "sawtooth", 0.16);
      ping(88, 0.6, 0.06, 30, "sine", 0.22);
    },
    event(kind: EventKind, r: Run) {
      voice.event(kind, r);
      if (kind === "rep") this.rep();
      if (kind === "fail") this.fail();
      if (kind === "load") {
        ping(1410, 0.24, 0, 900);
        ping(900, 0.26, 0.09, 500);
      }
      if (kind === "strain") {
        for (let n = 0; n < 6; n++) ping(94, 0.15, n * 0.265, 38, "sine", 0.3);
      }
      if (kind === "crush") {
        ping(113, 0.62, 0, 22, "sine", 0.58);
        ping(1455, 0.46, 0, 210, "triangle", 0.25);
        ping(567, 0.35, 0.08, 270);
        ping(392, 0.5, 0.75, 294);
        ping(294, 0.75, 1.15, 130);
      }
    },
    pause() {
      live = false;
      void ctx.suspend();
    },
    resume() {
      live = true;
      void ctx.resume();
    },
    dispose() {
      void ctx.close();
    },
  };
}
