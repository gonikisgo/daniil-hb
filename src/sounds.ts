import { mediaUrl } from "./mediaUrl";

// Real Windows XP scheme sounds, community-extracted from
// github.com/bartekl1/windows-ui-assets; cloned nodes let overlapping bursts
// overlap the way a popup storm does.
export const SOUND_FILES = {
  open: "spam/sounds/xp-notify.wav",
  ding: "spam/sounds/xp-ding.wav",
  ready: "spam/sounds/xp-exclamation.wav",
  close: "spam/sounds/xp-chord.wav",
  click: "spam/sounds/xp-menu-command.wav",
} as const;

export type SoundName = keyof typeof SOUND_FILES;

const players: Partial<Record<SoundName, HTMLAudioElement>> = {};

// Module-level so the swarm and the home buttons find them ready; the guard
// keeps Node-side imports (vitest) from touching a browser-only constructor.
if (typeof Audio !== "undefined") {
  for (const [name, path] of Object.entries(SOUND_FILES)) {
    const audio = new Audio(mediaUrl(path));
    audio.preload = "auto";
    players[name as SoundName] = audio;
  }
}

const activeAds = new Set<HTMLAudioElement>();
export function pauseAds(paused: boolean) {
  for (const node of activeAds) {
    if (paused) node.pause();
    else void node.play().catch(() => activeAds.delete(node));
  }
  for (const ctx of [audioCtx, screamerCtx]) {
    if (ctx) void (paused ? ctx.suspend() : ctx.resume()).catch(() => {});
  }
}

export function play(name: SoundName, ad = false) {
  const base = players[name];
  if (!base) return;
  const node = base.cloneNode(true) as HTMLAudioElement;
  node.volume = 0.5;
  if (ad) {
    activeAds.add(node);
    node.onended = () => activeAds.delete(node);
  }
  node.play().catch((error) => {
    if (error.name !== "AbortError") activeAds.delete(node);
    /* Autoplay policy or missing audio device. */
  });
}

let audioCtx: AudioContext | null = null;

function ensure(): AudioContext | null {
  try {
    const w = window as unknown as Record<string, unknown>;
    const Ctor = (w.AudioContext ?? w.webkitAudioContext) as
      | (new () => AudioContext)
      | undefined;
    if (!Ctor) return null;
    audioCtx ??= new Ctor();
    if (audioCtx.state === "suspended") void audioCtx.resume();
    return audioCtx;
  } catch {
    return null;
  }
}

// A ten-second funk groove for the rickroll show, composed here and
// scheduled upfront; the returned function fades it out early.
export function startFunk(): () => void {
  const ctx = ensure();
  if (!ctx) return () => {};
  try {
    const master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    const t0 = ctx.currentTime + 0.05;
    const beat = 0.5;

    const noise = ctx.createBuffer(
      1,
      Math.floor(ctx.sampleRate * 0.05),
      ctx.sampleRate,
    );
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    const kick = (at: number) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(150, at);
      osc.frequency.exponentialRampToValueAtTime(45, at + 0.12);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.5, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.15);
      osc.connect(gain);
      gain.connect(master);
      osc.start(at);
      osc.stop(at + 0.16);
    };
    const hat = (at: number) => {
      const src = ctx.createBufferSource();
      src.buffer = noise;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.15, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.05);
      src.connect(gain);
      gain.connect(master);
      src.start(at);
    };
    const bass = (at: number, freq: number) => {
      const osc = ctx.createOscillator();
      osc.type = "square";
      osc.frequency.value = freq;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.2, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.4);
      osc.connect(gain);
      gain.connect(master);
      osc.start(at);
      osc.stop(at + 0.42);
    };

    const NOTES = [55, 55, 65.4, 73.4, 55, 55, 82.4, 65.4];
    for (let b = 0; b < 20; b++) {
      const at = t0 + b * beat;
      kick(at);
      hat(at + beat / 2);
      bass(at, NOTES[b % NOTES.length]);
    }

    return () => {
      const now = ctx.currentTime;
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    };
  } catch {
    return () => {};
  }
}

let screamerCtx: AudioContext | null = null;

// Decaying noise as the convolver impulse: the classic synthetic plate.
function impulse(ctx: AudioContext): AudioBuffer {
  const seconds = 1.8;
  const buffer = ctx.createBuffer(
    2,
    Math.floor(ctx.sampleRate * seconds),
    ctx.sampleRate,
  );
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2.5;
    }
  }
  return buffer;
}

// The jump-scare: a wailing siren with a shriek sliding over it, drowned in
// plate reverb and pushed loud, because no clean public-domain screamer
// exists to borrow.
export function playScreamer() {
  try {
    const w = window as unknown as Record<string, unknown>;
    const Ctor = (w.AudioContext ?? w.webkitAudioContext) as
      | (new () => AudioContext)
      | undefined;
    if (!Ctor) return;
    screamerCtx ??= new Ctor();
    if (screamerCtx.state === "suspended") void screamerCtx.resume();
    const ctx = screamerCtx;
    const t = ctx.currentTime;

    // Compressor first, so pushing the levels stays loud instead of clipping.
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.ratio.value = 6;
    comp.connect(ctx.destination);

    const reverb = ctx.createConvolver();
    reverb.buffer = impulse(ctx);
    const wet = ctx.createGain();
    wet.gain.value = 1;
    reverb.connect(wet);
    wet.connect(comp);

    const dry = ctx.createGain();
    dry.gain.value = 0.9;
    dry.connect(comp);
    dry.connect(reverb);

    // Sub-bass wobble under the wail: the part you feel in the chest.
    const bass = ctx.createOscillator();
    bass.type = "sine";
    bass.frequency.setValueAtTime(60, t);
    bass.frequency.linearRampToValueAtTime(38, t + 0.8);
    bass.frequency.linearRampToValueAtTime(55, t + 1.6);
    const bgain = ctx.createGain();
    bgain.gain.setValueAtTime(0.6, t);
    bgain.gain.exponentialRampToValueAtTime(0.001, t + 1.6);
    bass.connect(bgain);
    bgain.connect(dry);
    bass.start(t);
    bass.stop(t + 1.6);

    const siren = ctx.createOscillator();
    siren.type = "sawtooth";
    siren.frequency.setValueAtTime(440, t);
    siren.frequency.linearRampToValueAtTime(880, t + 0.3);
    siren.frequency.linearRampToValueAtTime(440, t + 0.6);
    siren.frequency.linearRampToValueAtTime(880, t + 0.9);
    siren.frequency.linearRampToValueAtTime(500, t + 1.4);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.45, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 1.4);
    siren.connect(gain);
    gain.connect(dry);
    siren.start(t);
    siren.stop(t + 1.4);

    const scream = ctx.createOscillator();
    scream.type = "square";
    scream.frequency.setValueAtTime(1800, t);
    scream.frequency.exponentialRampToValueAtTime(500, t + 1);
    const sgain = ctx.createGain();
    sgain.gain.setValueAtTime(0.32, t);
    sgain.gain.exponentialRampToValueAtTime(0.001, t + 1);
    scream.connect(sgain);
    sgain.connect(dry);
    scream.start(t);
    scream.stop(t + 1);
  } catch {
    /* Audio may be unavailable. */
  }
}
