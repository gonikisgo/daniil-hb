import type { EventKind } from "./run";

export function gymSound() {
  const ctx = new AudioContext();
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
    tap() {
      ping(230, 0.05, 0, 185, "square", 0.05);
    },
    rep() {
      ping(620, 0.11);
      ping(930, 0.17, 0.09);
    },
    beer() {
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
    win() {
      for (const [i, hz] of [523, 659, 784, 1046].entries())
        ping(hz, i === 3 ? 0.7 : 0.24, i * 0.16, hz, "triangle", 0.12);
      ping(131, 0.9, 0.5, 65, "sine", 0.2);
    },
    event(kind: EventKind) {
      if (kind === "rep") this.rep();
      else if (kind === "fail") this.fail();
      else if (kind === "win") this.win();
    },
    pause() {
      void ctx.suspend();
    },
    resume() {
      void ctx.resume();
    },
    dispose() {
      void ctx.close();
    },
  };
}
