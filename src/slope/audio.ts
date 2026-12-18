import type { Kind } from "./world";

export function slopeSound() {
  const ctx = new AudioContext();
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const wind = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    level = ctx.createGain();
  wind.buffer = buffer;
  wind.loop = true;
  filter.type = "lowpass";
  level.gain.value = 0;
  wind.connect(filter).connect(level).connect(ctx.destination);
  wind.start();
  function ping(hz: number, len: number, delay = 0, end = hz) {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain(),
      t = ctx.currentTime + delay;
    osc.type = "triangle";
    osc.frequency.setValueAtTime(hz, t);
    osc.frequency.exponentialRampToValueAtTime(end, t + len);
    gain.gain.setValueAtTime(0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + len);
  }
  return {
    update(speed: number, turn: number) {
      filter.frequency.setTargetAtTime(
        170 + speed * 30 + Math.abs(turn) * 650,
        ctx.currentTime,
        0.12,
      );
      level.gain.setTargetAtTime(speed * 0.007, ctx.currentTime, 0.08);
    },
    event(kind: Kind) {
      if (kind === "beer") {
        ping(1250, 0.19);
        ping(1800, 0.28, 0.09);
      } else if (kind === "shot") ping(320, 0.65, 0, 1800);
      else if (kind === "pickle") {
        ping(560, 0.16);
        ping(850, 0.25, 0.13);
      } else ping(210, 0.54, 0, 38);
    },
    crash() {
      ping(130, 0.9, 0, 22);
      ping(420, 0.18, 0.1, 65);
      ping(930, 0.8, 0.57);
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
