import {
  type PointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { edgesOf, paintBars } from "../bars";
import { mediaUrl } from "../mediaUrl";
import { markCompleted, saveBest } from "../navigation";
import { preloadVoice, slopeLines } from "../voice";
import { slopeSound } from "./audio";
import { advance, createRun, duration, liters, type Move, trick } from "./run";
import s from "./Slope.module.css";
import { world } from "./world";

type Phase = "intro" | "run" | "pause" | "result" | "error";

const moves: Record<string, Move | undefined> = {
  " ": "spin",
  ArrowUp: "flip",
  ArrowDown: "switch",
};

const gestures = [
  ["steer", "Руль", "веди"],
  ["tap", "360°", "тап-тап"],
  ["up", "Сальто", "вверх"],
  ["down", "Switch", "вниз"],
] as const;

export default function Slope({
  back,
  best,
}: {
  back: () => void;
  best: number;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const finger = useRef(0);
  // A flick is measured from a recent anchor, so it also works mid-drag.
  const touch = useRef({ x: 0, y: 0, at: 0, moved: 0, down: 0, tap: -1e4 });
  const run = useRef(createRun());
  const sound = useRef<ReturnType<typeof slopeSound> | null>(null);
  const mode = useRef<Phase>("intro");
  const [phase, setPhase] = useState<Phase>("intro");
  // Open snow replaces the dark start panel at the foot of the screen.
  useEffect(() => {
    paintBars(phase === "run" ? ["#2376bf", "#eef6fd"] : edgesOf("slope"));
  }, [phase]);
  const [, refresh] = useState(0);
  const [record, setRecord] = useState(best);
  const [mute, setMute] = useState(false);
  const [stats, setStats] = useState(false);
  const change = useCallback((next: Phase) => {
    mode.current = next;
    setPhase(next);
  }, []);
  const perform = useCallback((move: Move) => {
    if (mode.current === "run" && trick(run.current, move))
      sound.current?.trick(run.current);
  }, []);
  useEffect(() => preloadVoice(slopeLines), []);
  useEffect(() => {
    if (!canvas.current) return;
    let view: ReturnType<typeof world>;
    try {
      view = world(canvas.current);
    } catch {
      change("error");
      return;
    }
    let frame = 0,
      last = performance.now(),
      lastUI = 0;
    const keys = new Set<string>();
    function tick(now: number) {
      const dt = Math.max(0, Math.min(0.5, (now - last) / 1000));
      last = now;
      const state = mode.current;
      const r = run.current;
      if (state === "run") {
        const steer =
          Number(keys.has("ArrowRight")) - Number(keys.has("ArrowLeft"));
        if (steer)
          r.target = Math.max(-3.7, Math.min(3.7, r.target + steer * dt * 6));

        for (let remaining = dt; remaining > 0; remaining -= 1 / 60)
          advance(r, Math.min(remaining, 1 / 60), (kind) =>
            sound.current?.event(kind, r),
          );
        if (now - lastUI > 65) {
          lastUI = now;
          refresh(now);
          sound.current?.update(r);
        }
        if (r.time >= duration) {
          sound.current?.pause();
          markCompleted("slope");
          setRecord(saveBest(r.beers));
          change("result");
        }
      }
      if (state === "intro" || state === "run") {
        view.render(r, state === "intro", now / 1000);
      }
      frame = requestAnimationFrame(tick);
    }
    const pause = () => {
      keys.clear();
      if (mode.current === "run") {
        change("pause");
        sound.current?.pause();
      }
    };
    const down = (e: KeyboardEvent) => {
      keys.add(e.key);
      const move = moves[e.key];
      if (!move || mode.current !== "run") return;
      if (e.target instanceof HTMLButtonElement) return;
      e.preventDefault();
      if (!e.repeat) perform(move);
    };
    const up = (e: KeyboardEvent) => keys.delete(e.key);
    const visibility = () => {
      if (document.hidden) pause();
    };
    frame = requestAnimationFrame(tick);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("blur", pause);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      cancelAnimationFrame(frame);
      view.dispose();
      sound.current?.dispose();
      sound.current = null;
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("blur", pause);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [change, perform]);
  function start() {
    if (phase !== "pause") {
      run.current = createRun();
      setStats(false);
    }
    change("run");
    if (!mute) {
      try {
        sound.current ??= slopeSound();
        sound.current.resume();
      } catch {
        setMute(true);
      }
    }
  }
  function steer(e: PointerEvent<HTMLCanvasElement>) {
    if (
      !e.isPrimary ||
      phase !== "run" ||
      !e.currentTarget.hasPointerCapture(e.pointerId)
    )
      return;
    const delta = (e.clientX - finger.current) / e.currentTarget.clientWidth;
    finger.current = e.clientX;
    run.current.target = Math.max(
      -3.7,
      Math.min(3.7, run.current.target + delta * 13),
    );
    const g = touch.current;
    const now = e.timeStamp;
    const dx = e.clientX - g.x,
      dy = e.clientY - g.y;
    g.moved = Math.max(g.moved, Math.hypot(dx, dy));
    if (now < g.at) return;
    if (Math.abs(dy) > 40 && Math.abs(dy) > 1.5 * Math.abs(dx)) {
      perform(dy < 0 ? "flip" : "switch");
      // Let the rest of the same flick pass.
      Object.assign(g, { x: e.clientX, y: e.clientY, at: now + 350 });
    } else if (now - g.at > 220)
      Object.assign(g, { x: e.clientX, y: e.clientY, at: now });
  }
  function press(e: PointerEvent<HTMLCanvasElement>) {
    if (phase !== "run" || !e.isPrimary) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    finger.current = e.clientX;
    const at = e.timeStamp;
    const double = at - touch.current.tap < 300;
    if (double) perform("spin");
    touch.current = {
      x: e.clientX,
      y: e.clientY,
      at,
      down: at,
      tap: -1e4,
      // The second tap must not start another pair.
      moved: double ? 99 : 0,
    };
  }
  function release(e: PointerEvent<HTMLCanvasElement>) {
    const g = touch.current;
    if (e.isPrimary && g.moved < 14 && e.timeStamp - g.down < 220)
      g.tap = e.timeStamp;
  }
  const r = run.current;
  const landed = r.time >= 87;
  return (
    <section className={s.game} aria-label="Держи моё пиво">
      <canvas
        ref={canvas}
        aria-label="Снежный склон"
        onPointerDown={press}
        onPointerUp={release}
        onPointerMove={steer}
      />
      <img
        className={s.photo}
        data-visible={landed}
        alt=""
        src={mediaUrl("slope/finish.jpg")}
      />
      <header
        style={{
          visibility: phase === "run" && r.time >= 83 ? "hidden" : "visible",
        }}
      >
        <button type="button" aria-label="Назад" onClick={back}>
          ‹
        </button>
        {phase === "run" && (
          <div>
            {liters(r.beers)} <small>{Math.round(r.speed * 3.6)} км/ч</small>
          </div>
        )}
        {phase === "run" ? (
          <button
            type="button"
            aria-label="Пауза"
            onClick={() => {
              sound.current?.pause();
              change("pause");
            }}
          >
            Ⅱ
          </button>
        ) : (
          <button
            type="button"
            aria-label={mute ? "Включить звук" : "Выключить звук"}
            onClick={() => {
              if (!mute) {
                sound.current?.dispose();
                sound.current = null;
              }
              setMute(!mute);
            }}
          >
            {mute ? "🔇" : "🔊"}
          </button>
        )}
      </header>
      {phase === "intro" && (
        <>
          <div className={s.title}>
            <strong>ПИВНАЯ ПОЛЯНА • 90 СЕК</strong>
            <h1>
              Держи моё
              <br />
              пиво!
            </h1>
          </div>
          <div className={s.start}>
            <ul className={s.moves}>
              {gestures.map(([gesture, name, hint]) => (
                <li key={gesture}>
                  <i data-gesture={gesture} aria-hidden="true" />
                  <b>{name}</b>
                  <span>{hint}</span>
                </li>
              ))}
            </ul>
            <p>
              Второй трюк в полёте — <b>грэб</b>
              <br />
              Прыжок через лыжника — <b>+0,5 л</b>
            </p>
            <button type="button" className={s.cta} onClick={start}>
              Поехали!
            </button>
            <small>Личный рекорд · {liters(record)}</small>
          </div>
        </>
      )}
      {phase === "run" && (
        <>
          <div className={s.hud} style={{ opacity: r.time >= 83 ? 0 : 1 }}>
            <progress value={r.time} max={duration} />
          </div>
          {r.time < r.until && (
            <p key={r.until} className={s.feedback}>
              {r.message}
            </p>
          )}
          {landed && <div className={s.white} aria-hidden="true" />}
        </>
      )}
      {phase === "pause" && (
        <div className={s.pause}>
          <h2>Пауза</h2>
          <button className={s.cta} type="button" onClick={start}>
            Продолжить
          </button>
        </div>
      )}
      {phase === "error" && (
        <div className={s.pause}>
          Для спуска нужен WebGL 2. Открой сайт в Safari с включённой
          3D-графикой.
        </div>
      )}
      {phase === "result" && (
        <div className={s.end}>
          <div className={s.alert}>
            {stats ? (
              <>
                <h2>Заезд завершён</h2>
                <p>
                  {Math.round(r.meters)} м · {liters(r.beers)} · Столкновений{" "}
                  {r.hits} · Трюков {r.tricks}
                </p>
                <p>Личный рекорд · {liters(record)}</p>
              </>
            ) : (
              <>
                <h2>Обнаружено сильное падение</h2>
                <p>Похоже, вы хорошо провели время.</p>
              </>
            )}
            <button
              type="button"
              className={s.cta}
              onClick={() => (stats ? back() : setStats(true))}
            >
              {stats ? "В меню" : "Я в порядке"}
            </button>
            <button type="button" className={s.retry} onClick={start}>
              Ещё по одной
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
