import {
  type PointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { saveGymBest } from "../navigation";
import { gymSound } from "./audio";
import s from "./Gym.module.css";
import { advance, createRun, drink, prompt, tap, weights } from "./run";
import { world } from "./world";

type Phase = "intro" | "run" | "pause" | "result" | "error";

const CONFETTI = Array.from({ length: 22 }, (_, i) => ({
  left: `${((i * 41) % 97) + 1}%`,
  delay: `${(i % 7) * 0.22}s`,
  duration: `${2.1 + (i % 5) * 0.35}s`,
  color: ["#ff8224", "#ffd04c", "#e8c2a8", "#9ad0a0", "#ff5f9e"][i % 5],
  width: i % 3 ? 7 : 10,
  height: i % 3 ? 12 : 7,
}));

export default function Gym({
  back,
  best,
}: {
  back: () => void;
  best: number;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<ReturnType<typeof world> | null>(null);
  const run = useRef(createRun());
  const sound = useRef<ReturnType<typeof gymSound> | null>(null);
  const mode = useRef<Phase>("intro");
  const beerSince = useRef(-1);
  const lift = useRef(0);
  const [phase, setPhase] = useState<Phase>("intro");
  const [, refresh] = useState(0);
  const [record, setRecord] = useState(best);
  const [mute, setMute] = useState(false);
  const [chug, setChug] = useState(0);
  const change = useCallback((next: Phase) => {
    mode.current = next;
    setPhase(next);
  }, []);

  useEffect(() => {
    if (!canvas.current) return;
    try {
      view.current = world(canvas.current);
    } catch {
      change("error");
      return;
    }
    let frame = 0,
      last = performance.now(),
      lastUI = 0,
      wasUp = false;
    function tick(now: number) {
      const dt = Math.max(0, Math.min(0.5, (now - last) / 1000));
      last = now;
      const state = mode.current;
      const r = run.current;
      if (state === "run") {
        // Unrack first: the bar leaves the hooks before any rep counts.
        if (lift.current < 1)
          lift.current = Math.min(1, lift.current + dt / 0.5);
        else
          for (let remaining = dt; remaining > 0; remaining -= 1 / 60)
            advance(r, Math.min(remaining, 1 / 60), (kind) =>
              sound.current?.event(kind),
            );
        if (r.won) {
          setRecord(saveGymBest(Math.round(r.time)));
          change("result");
        }
        if (now - lastUI > 65) {
          lastUI = now;
          refresh(now);
        }
      }
      const up = r.beerUntil > r.time;
      if (up && !wasUp) {
        wasUp = true;
        beerSince.current = now / 1000;
      } else if (!up) {
        wasUp = false;
        beerSince.current = -1;
      }
      if (state !== "error" && view.current)
        view.current.render({
          progress: r.progress,
          weight: r.weight,
          idle: now / 1000,
          shake: r.shake,
          beerUp: up,
          beerT: beerSince.current < 0 ? 0 : now / 1000 - beerSince.current,
          lift: lift.current,
          won: r.won,
        });
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    const pause = () => {
      if (mode.current === "run") {
        change("pause");
        sound.current?.pause();
      }
    };
    const key = (e: KeyboardEvent) => {
      if (
        (e.key === " " || e.key === "Enter") &&
        mode.current === "run" &&
        !e.repeat
      ) {
        e.preventDefault();
        tap(run.current);
        sound.current?.tap();
      }
    };
    const visibility = () => {
      if (document.hidden) pause();
    };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("blur", pause);
    window.addEventListener("keydown", key);
    return () => {
      cancelAnimationFrame(frame);
      view.current?.dispose();
      view.current = null;
      sound.current?.dispose();
      sound.current = null;
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("blur", pause);
      window.removeEventListener("keydown", key);
    };
  }, [change]);

  function start() {
    if (phase !== "pause") {
      run.current = createRun();
      lift.current = 0;
      setChug(0);
    }
    change("run");
    if (!mute) {
      try {
        sound.current ??= gymSound();
        sound.current.resume();
      } catch {
        setMute(true);
      }
    }
  }
  function press(e: PointerEvent<HTMLCanvasElement>) {
    if (!e.isPrimary || phase !== "run") return;
    const box = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - box.left) / box.width;
    const ny = (e.clientY - box.top) / box.height;
    if (view.current?.pickBeer(nx, ny) && drink(run.current)) {
      sound.current?.beer();
      setChug((key) => key + 1);
    } else {
      tap(run.current);
      sound.current?.tap();
    }
    refresh(performance.now());
  }
  const r = run.current;
  return (
    <section className={s.game} aria-label="Жим 100 кг" data-phase={phase}>
      <canvas
        ref={canvas}
        aria-label="Зал: Даниил на скамье жмет штангу"
        onPointerDown={press}
      />
      <div className={s.flash} aria-hidden="true" data-on={r.flash > 0} />
      {chug > 0 && (
        <b className={s.float} key={chug} aria-hidden="true">
          +x2 протеин
        </b>
      )}
      <header>
        <button type="button" aria-label="Назад" onClick={back}>
          ‹
        </button>
        {phase === "run" && (
          <div>
            {weights[r.weight]} КГ <small>реп {r.reps}</small>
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
              if (!mute) sound.current?.pause();
              setMute(!mute);
            }}
          >
            {mute ? "🔇" : "🔊"}
          </button>
        )}
      </header>
      {phase === "run" && (
        <div className={s.hud}>
          <progress value={r.progress * 100} max={100} aria-label="Штанга" />
          <div className={s.ladder}>
            {weights.map((kg, i) => (
              <i
                key={kg}
                data-state={
                  i < r.weight ? "done" : i === r.weight ? "now" : "next"
                }
              >
                {kg}
              </i>
            ))}
          </div>
          {prompt(r) && <p>{prompt(r)}</p>}
        </div>
      )}
      {phase === "run" && r.time < 3.5 && <div className={s.mash}>ЖМИ!</div>}
      {phase === "intro" && (
        <>
          <div className={s.title}>
            <strong>ДРУГ МЕЧТАЕТ О 100 КГ</strong>
            <h1>
              Даниил жмёт
              <br />
              100 кг!
            </h1>
          </div>
          <div className={s.start}>
            <p>
              Тапай по экрану — выжимай штангу.
              <br />
              Хватай пиво на полу — протеин от JIM удвоит силу.
              <br />
              Прижмёт — штанга упадет на шаг вниз.
            </p>
            <button type="button" className={s.cta} onClick={start}>
              Жмём!
            </button>
            <small>
              Личный рекорд · {record > 0 ? `${record} с` : "еще не жат"}
            </small>
          </div>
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
          Для зала нужна WebGL 2. Открой сайт в Safari с включенной 3D-графикой.
        </div>
      )}
      {phase === "result" && (
        <div className={s.end}>
          <div className={s.confetti} aria-hidden="true">
            {CONFETTI.map((piece) => (
              <span
                key={`${piece.left}-${piece.delay}`}
                style={{
                  left: piece.left,
                  animationDelay: piece.delay,
                  animationDuration: piece.duration,
                  background: piece.color,
                  width: piece.width,
                  height: piece.height,
                }}
              />
            ))}
          </div>
          <div className={s.alert}>
            <h2>ДАНИИЛ ЖМЁТ 100 КГ! 🏆</h2>
            <p>
              Даниил выжал 100 кг за друга. Протеин от JIM официально работает.
            </p>
            <p>
              {Math.round(r.time)} с • пива выпито: {r.beers} • прижимов:{" "}
              {r.fails}
            </p>
            <p>Личный рекорд · {record} с</p>
            <button type="button" className={s.cta} onClick={start}>
              Еще раз
            </button>
            <button type="button" className={s.retry} onClick={back}>
              В меню
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
