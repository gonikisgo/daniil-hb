import { slopeLines, slopeVoice, voicePlayer } from "../voice";
import type { Cue, Run } from "./run";

export function slopeSound() {
  const ctx = new AudioContext();
  const player = voicePlayer(ctx, slopeLines);
  const voice = slopeVoice(player.say);
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const music = ctx.createGain();
  music.connect(ctx.destination);
  function noise(
    type: BiquadFilterType,
    hz: number,
    output: AudioNode = ctx.destination,
    delay = 0,
    duration = 0,
    volume = 0,
  ) {
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    src.buffer = buffer;
    src.loop = true;
    filter.type = type;
    filter.frequency.value = hz;
    const at = ctx.currentTime + delay;
    gain.gain.setValueAtTime(volume, at);
    src.connect(filter).connect(gain).connect(output);
    src.start(at, Math.random());
    if (duration) {
      gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
      src.stop(at + duration);
    }
    return { frequency: filter.frequency, level: gain.gain };
  }
  const wind = noise("lowpass", 450),
    edge = noise("bandpass", 1800),
    whistle = noise("bandpass", 900);
  function tone(
    hz: number,
    len: number,
    delay = 0,
    end = hz,
    volume = 0.13,
    output: AudioNode = ctx.destination,
    type: OscillatorType = "triangle",
  ) {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain(),
      at = ctx.currentTime + delay;
    osc.type = type;
    osc.frequency.setValueAtTime(hz, at);
    osc.frequency.exponentialRampToValueAtTime(end, at + len);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + len);
    osc.connect(gain).connect(output);
    osc.start(at);
    osc.stop(at + len);
  }
  // 120 BPM. Schedule short phrases ahead on the audio clock.
  const roots = [110, 87.31, 130.81, 98, 110, 87.31, 146.83, 98];
  const melody = [12, 0, 19, 15, 0, 12, 22, 19, 12, 0, 15, 0, 19, 22, 0, 24];
  let next = 0,
    step = 0,
    previous = -1;
  function beat() {
    const delay = Math.max(0, next - ctx.currentTime);
    const bar = Math.floor(step / 8),
      i = step % 8,
      root = roots[bar % roots.length];
    if (i % 2 === 0) tone(145, 0.23, delay, 46, 0.2, music, "sine");
    if (i === 2 || i === 6) noise("bandpass", 1700, music, delay, 0.17, 0.13);
    if (i % 2) noise("highpass", 6700, music, delay, 0.08, 0.048);
    if ([0, 3, 4, 6].includes(i)) {
      const bass = i === 6 ? root * 1.5 : root;
      tone(bass, 0.41, delay, bass, 0.15, music);
    }
    const note = melody[step % 16];
    if (note && bar % 4 !== 3) {
      const hz = root * 2 ** (note / 12);
      tone(hz, 0.51, delay, hz, 0.064, music);
      tone(hz, 0.41, delay + 0.375, hz, 0.018, music);
    }
    step++;
    next += 0.25;
  }
  return {
    update(r: Run) {
      const { time: t, turn, speed } = r,
        now = ctx.currentTime;
      if (t < previous || previous < 0) {
        step = 0;
        next = now;
        previous = -1;
        player.stop();
      }
      voice.update(t);
      if (t < 82.8) {
        if (next < now - 0.25) next = now;
        while (next < now + 0.22) beat();
      }
      // Duck the music under his voice.
      const level = player.busy() ? 0.3 : 0.68;
      music.gain.setTargetAtTime(t < 82.8 ? level : 0, now, 0.08);
      const flying = t >= 83 || r.air > 0.1 || (t >= 44 && t < 45.4);
      const silent = t >= 86.57;
      wind.frequency.setTargetAtTime(170 + speed * 32, now, 0.1);
      wind.level.setTargetAtTime(silent ? 0 : speed * 0.007, now, 0.035);
      edge.frequency.setTargetAtTime(1450 + Math.abs(turn) * 1100, now, 0.05);
      edge.level.setTargetAtTime(
        flying ? 0 : speed * (0.003 + 0.01 * Math.abs(turn)),
        now,
        0.05,
      );
      whistle.frequency.setTargetAtTime(
        530 + Math.max(0, t - 83) * 360,
        now,
        0.12,
      );
      whistle.level.setTargetAtTime(flying && !silent ? 0.14 : 0, now, 0.035);
      if (previous < 32.3 && t >= 32.3) {
        for (const delay of [0, 0.16]) {
          tone(1370, 0.66, delay, 1368, 0.12);
          tone(2710, 0.4, delay, 2710, 0.047);
        }
      }
      if (previous < 87 && t >= 87) {
        noise("lowpass", 1150, ctx.destination, 0, 0.68, 0.78);
        tone(164, 0.65, 0, 34, 0.43);
        tone(360, 0.16, 0.08, 44, 0.18);
      }
      previous = t;
    },
    trick(r: Run) {
      if (r.jump === 0 && r.fakie) voice.event("switch", r);
      noise("bandpass", 1300, ctx.destination, 0, 0.3, 0.3);
      tone(240, 0.28, 0, 720, 0.09);
    },
    event(kind: Cue, r: Run) {
      voice.event(kind, r);
      if (kind === "wall" || kind === "switch") return;
      if (kind === "land") {
        noise("lowpass", 900, ctx.destination, 0, 0.24, 0.4);
        if (r.cleared && !r.spoiled)
          for (const [i, hz] of [660, 880, 1320].entries())
            tone(hz, 0.2, i * 0.07);
        return;
      }
      if (kind === "beer") {
        tone(920, 0.086, 0, 340, 0.22);
        noise("highpass", 3300, ctx.destination, 0.02, 0.4, 0.15);
        tone(1430, 0.32, 0.035, 1410, 0.067);
        for (const delay of [0.46, 0.73]) {
          tone(280, 0.15, delay, 115, 0.19, ctx.destination, "sine");
          tone(148, 0.1, delay + 0.09, 380, 0.1);
        }
      } else if (kind === "shot") tone(320, 0.65, 0, 1800);
      else if (kind === "pickle") {
        tone(560, 0.16);
        tone(850, 0.25, 0.13);
      } else {
        const tree = kind === "tree";
        noise(
          tree ? "highpass" : "lowpass",
          tree ? 1700 : 780,
          ctx.destination,
          0,
          0.37,
          tree ? 0.18 : 0.52,
        );
        tone(tree ? 420 : 190, 0.38, 0, 55, 0.26);
        tone(tree ? 630 : 156, 0.19, 0.09, 84);
      }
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
