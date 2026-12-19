import {
  type PointerEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { mediaUrl } from "./mediaUrl";
import { markCompleted, saveRound, type useNavigation } from "./navigation";
import s from "./Slot.module.css";
import { celebrate, playMachine } from "./slotEffects";
import { faces, initial, outcome } from "./slotGame";

export function SlotIcon() {
  return (
    <i className={s.iconFrame} aria-hidden="true">
      <em />
    </i>
  );
}

function Jackpot() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [cash, setCash] = useState(0);
  useEffect(() => {
    const stop = canvas.current && celebrate(canvas.current);
    const start = performance.now();
    const tick = setInterval(() => {
      const t = Math.min(1, (performance.now() - start) / 1900);
      setCash(Math.round(1000000 * (1 - (1 - t) ** 3)));
      if (t === 1) clearInterval(tick);
    }, 45);
    return () => {
      clearInterval(tick);
      stop?.();
    };
  }, []);
  return (
    <div className={s.jackpot}>
      <canvas ref={canvas} />
      <strong>ДЖЕКПОТ</strong>
      <output>{cash.toLocaleString("ru-RU")} ₽</output>
    </div>
  );
}

type Phase = "ready" | "spin" | "jackpot" | "black";
const lead = 7;
export function Slot({ nav }: { nav: ReturnType<typeof useNavigation> }) {
  const [phase, setPhase] = useState<Phase>("ready");
  const [turns, setTurns] = useState(initial);
  const [pull, setPull] = useState(0);
  const start = useRef<number | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const audio = useRef<AudioContext | null>(null);
  const timers = useRef<number[]>([]);
  const prize = nav.page === "prize";
  const [blocked, setBlocked] = useState(false);
  const [finished, setFinished] = useState(false);
  const busy = phase !== "ready";
  const won = turns.every((n) => n % 6 === turns[0] % 6);
  useEffect(
    () => () => {
      for (const id of timers.current) window.clearTimeout(id);
      void audio.current?.close();
      audio.current = null;
    },
    [],
  );
  useEffect(() => {
    const clip = video.current;
    if (!clip) return;
    if (prize) {
      if (clip.currentTime < lead - 0.15 || clip.ended) clip.currentTime = lead;
      if (clip.paused) void clip.play().catch(() => setBlocked(true));
    } else {
      clip.pause();
      clip.currentTime = 0;
      setFinished(false);
      setBlocked(false);
    }
  }, [prize]);
  function later(action: () => void, ms: number) {
    timers.current.push(window.setTimeout(action, ms));
  }
  function spin() {
    if (busy || prize) return;
    const round = nav.progress.round;
    const result = outcome(round);
    const win = result.every((id) => id === result[0]);
    setPhase("spin");
    setTurns((previous) =>
      previous.map((n, i) => n + (3 + i) * 6 + (result[i] - (n % 6))),
    );
    try {
      const ctx = audio.current ?? new AudioContext();
      audio.current = ctx;
      void ctx.resume().catch(() => {});
      playMachine(ctx, win);
    } catch {
      /* Audio can be unavailable in private webviews. */
    }
    timers.current = [];
    if (!win) {
      later(() => {
        saveRound(round + 1);
        setPhase("ready");
      }, 2650);
      return;
    }
    // Start on the user gesture. The MP4 has a silent lead-in matching the reels and fanfare.
    const clip = video.current;
    if (clip) {
      clip.currentTime = 0;
      void clip.play().catch(() => {});
    }
    later(() => {
      markCompleted("slot");
      setPhase("jackpot");
    }, 3950);
    later(() => setPhase("black"), 6690);
    later(() => {
      saveRound(round + 1);
      setPhase("ready");
      nav.push("prize");
    }, lead * 1000);
  }
  function move(e: PointerEvent<HTMLButtonElement>) {
    if (
      start.current === null ||
      !e.currentTarget.hasPointerCapture(e.pointerId)
    )
      return;
    setPull(
      Math.max(
        0,
        Math.min(
          1,
          (e.clientY - start.current) / (e.currentTarget.clientHeight * 0.65),
        ),
      ),
    );
  }
  function release() {
    start.current = null;
    setPull(0);
  }
  return (
    <section className={s.room} aria-label="Сорвать куш" data-phase={phase}>
      <header>
        <button type="button" onClick={nav.back} aria-label="Назад">
          ‹
        </button>
        <h1>Сорвать куш</h1>
      </header>
      {!prize && (
        <div className={s.stage}>
          <div className={s.machine} data-win={phase === "jackpot"}>
            <div className={s.lights} />
            <div
              className={s.window}
              role="img"
              aria-label={
                busy
                  ? "Барабаны вращаются"
                  : won
                    ? "Три одинаковые головы"
                    : "Барабаны"
              }
            >
              {["left", "middle", "right"].map((key, i) => (
                <Reel
                  key={key}
                  target={turns[i]}
                  duration={[1150, 1950, won ? 3900 : 2550][i]}
                />
              ))}{" "}
            </div>
            <div className={s.plate}>Потяни за рычаг</div>
            <button
              type="button"
              aria-label="Потянуть рычаг"
              className={s.lever}
              disabled={busy}
              onPointerDown={(e) => {
                if (!e.isPrimary || e.button !== 0) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                start.current = e.clientY;
              }}
              onPointerMove={move}
              onPointerUp={(e) => {
                if (start.current === null || !e.isPrimary) return;
                const delta = e.clientY - start.current;
                release();
                if (delta > e.currentTarget.clientHeight * 0.53) spin();
              }}
              onPointerCancel={release}
              onLostPointerCapture={release}
              onKeyDown={(e) => {
                if (!e.repeat && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  spin();
                }
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  top: `${13 + pull * 62}%`,
                  transition: pull ? "none" : undefined,
                }}
              />
              <i
                style={{
                  top: `${pull * 62}%`,
                  transition: pull ? "none" : undefined,
                }}
              />
            </button>
          </div>
        </div>
      )}
      {phase === "jackpot" && <Jackpot />}
      {prize && (
        <button
          type="button"
          className={s.dismiss}
          aria-label="Закрыть кружок"
          onClick={nav.back}
        />
      )}
      <div className={s.prize} aria-hidden={!prize} data-active={prize}>
        <video
          ref={video}
          playsInline
          preload="auto"
          src={mediaUrl("slot/bird.mp4")}
          onEnded={() => setFinished(true)}
          onPlaying={() => setBlocked(false)}
        >
          <track kind="captions" />
        </video>
        {blocked && (
          <button
            type="button"
            onClick={() => {
              void video.current?.play().catch(() => setBlocked(true));
            }}
          >
            Смотреть со звуком
          </button>
        )}
        {finished && (
          <div>
            <h2>Вас обосрала птица.</h2>
            <p>Это к деньгам!</p>
          </div>
        )}
      </div>
    </section>
  );
}

function Reel({ target, duration }: { target: number; duration: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const angle = useRef(target);
  useLayoutEffect(() => {
    const cells = Array.from(ref.current?.children ?? []) as HTMLElement[];
    const from = angle.current;
    const start = performance.now();
    const instant =
      from === target || matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    function draw(now: number) {
      const t = instant
        ? 1
        : Math.min(1, Math.max(0, (now - start) / duration));
      const overshoot = t > 0.8 ? 0.24 * Math.sin((t - 0.8) * Math.PI * 5) : 0;
      angle.current = target - (target - from) * (1 - t) ** 2.4 + overshoot;
      // Project the visible half of the drum, excluding rear faces even in flattened WebKit layers.
      for (const [id, cell] of cells.entries()) {
        const theta = ((id - angle.current) * Math.PI) / 3;
        const depth = Math.cos(theta);
        cell.hidden = depth < 0;
        if (depth >= 0)
          cell.style.transform = `translateY(${Math.sin(theta) * 52}%) scaleY(${0.18 + 0.82 * depth})`;
      }
      if (t < 1) frame = requestAnimationFrame(draw);
    }
    draw(start);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);
  return (
    <div className={s.reel}>
      <div ref={ref} className={s.drum}>
        {faces.map((id) => (
          <img
            key={id}
            alt=""
            draggable={false}
            src={mediaUrl(`slot/${id}.webp`)}
          />
        ))}
      </div>
    </div>
  );
}
