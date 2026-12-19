import {
  type PointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { markCompleted, saveGymBest } from "../navigation";
import { gymLines, preloadVoice } from "../voice";
import { gymSound } from "./audio";
import s from "./Gym.module.css";
import { advance, beerUp, createRun, drink, quips, tap, weights } from "./run";
import { world } from "./world";

const dialMarks = Array.from({ length: 31 }, (_, i) => i);
type Phase = "intro" | "run" | "pause" | "result" | "error";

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
  const lift = useRef(0);
  const [phase, setPhase] = useState<Phase>("intro");
  const [, refresh] = useState(0);
  const [record, setRecord] = useState(best);
  const [mute, setMute] = useState(false);
  const [beerCount, setBeerCount] = useState(0);
  const change = useCallback((next: Phase) => {
    mode.current = next;
    setPhase(next);
  }, []);

  useEffect(() => preloadVoice(gymLines), []);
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
      lastUI = 0;
    let clock = 0;
    function tick(now: number) {
      const dt = Math.max(0, Math.min(0.5, (now - last) / 1000));
      last = now;
      const state = mode.current;
      const r = run.current;
      if (state !== "pause") clock += dt;
      if (state === "run") {
        // Unrack first: the bar leaves the hooks before any rep counts.
        if (lift.current < 1)
          lift.current = Math.min(1, lift.current + dt / 0.5);
        else
          for (let remaining = dt; remaining > 0; remaining -= 1 / 60)
            advance(r, Math.min(remaining, 1 / 60), (kind) => {
              sound.current?.event(kind, r);
              if (kind === "rep" && r.time80) setRecord(saveGymBest(r.time80));
            });
        if (r.done) {
          sound.current?.result();
          markCompleted("gym");
          change("result");
        }
        if (now - lastUI > 65) {
          lastUI = now;
          refresh(now);
        }
      }
      if (state !== "error" && state !== "pause" && view.current)
        view.current.render({
          progress: r.progress,
          weight: r.weight,
          idle: clock,
          shake: r.shake,
          beerUp: beerUp(r),
          ending: r.ending,
          rest: r.failed ? 0 : r.rest,
          lift: lift.current,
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
        if (run.current.rest || run.current.ending) return;
        tap(run.current);
        sound.current?.tap(run.current);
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
      setBeerCount(0);
    }
    change("run");
    if (!mute) {
      try {
        sound.current ??= gymSound();
        sound.current.resume();
        if (phase !== "pause") sound.current.start(phase === "result");
      } catch {
        setMute(true);
      }
    }
  }
  function press(e: PointerEvent<HTMLCanvasElement>) {
    if (
      !e.isPrimary ||
      phase !== "run" ||
      run.current.rest ||
      run.current.ending
    )
      return;
    const box = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - box.left) / box.width;
    const ny = (e.clientY - box.top) / box.height;
    if (view.current?.pickBeer(nx, ny) && drink(run.current)) {
      sound.current?.beer(run.current);
      setBeerCount((key) => key + 1);
    } else {
      tap(run.current);
      sound.current?.tap(run.current);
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
      <header>
        <button type="button" aria-label="Назад" onClick={back}>
          ‹
        </button>
        <span>
          ПОДВАЛ <em>№ 24</em>
        </span>
        {phase === "run" && !r.ending ? (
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
              else if (phase === "run" || phase === "result")
                sound.current?.resume();
              setMute(!mute);
            }}
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M3 9H7L12 5V19L7 15H3Z" />
              <path
                d={
                  mute
                    ? "M16 9L22 15M22 9L16 15"
                    : "M16 8Q20 12 16 16M19 5Q26 12 19 19"
                }
              />
            </svg>
          </button>
        )}
      </header>
      {phase === "intro" && (
        <>
          <div className={s.title}>
            <h1>
              ЖИМ <i>100</i> КГ
            </h1>
            <p>Даня, ты же говорил, что сотку жмёшь?</p>
          </div>
          <div className={s.start}>
            <p>
              Каждый тап поднимает штангу.
              <br />
              Пока не жмёшь, она опускается.
            </p>
            <button type="button" className={s.cta} onClick={start}>
              Жмём!
            </button>
            {record > 0 && <small>Рекорд до 80 кг · {record} с</small>}
          </div>
        </>
      )}
      {phase === "run" && !r.ending && (
        <>
          <div className={s.hud}>
            <strong>
              {weights[r.weight]} <i>кг</i>
            </strong>
            <div className={s.ladder}>
              {weights.map((kg, i) => (
                <b
                  key={kg}
                  data-state={
                    i < r.weight ? "done" : i === r.weight ? "now" : "next"
                  }
                >
                  {kg}
                </b>
              ))}
            </div>
          </div>
          <div className={s.controls}>
            {r.rest > 0 ? (
              <>
                <strong>
                  {r.failed ? "Придавило!" : weights[r.weight] + " кг взято!"}
                </strong>
                <p>
                  {r.failed ? "Ещё разок на том же весе." : quips[r.weight]}
                </p>
              </>
            ) : (
              <>
                <p>
                  {r.boost > 0
                    ? `Протеин JIM  ×2  ·  ${r.boost.toFixed(1)} с`
                    : beerUp(r)
                      ? "Хватай пиво!"
                      : !r.taps
                        ? "Тапай по экрану"
                        : r.time - r.lastTap > 0.45
                          ? "Чаще, Даня!"
                          : r.weight === 4
                            ? "Ещё чуть-чуть…"
                            : "Держи темп"}
                </p>
                <svg
                  className={s.dial}
                  viewBox="0 0 240 104"
                  role="img"
                  aria-label={`Высота штанги ${Math.round(r.progress * 100)}%`}
                >
                  <path
                    d="M14 94 A108 108 0 0 1 226 94"
                    fill="none"
                    stroke="#111a1f"
                    strokeWidth="17"
                  />
                  {dialMarks.map((i) => (
                    <path
                      key={i * 5.2}
                      d={i % 5 === 0 ? "M120 4V20" : "M120 4V14"}
                      transform={`rotate(${i * 5.2 - 78} 120 114)`}
                      stroke={
                        i <= r.progress * 30
                          ? i >= 27
                            ? "#ff6043"
                            : "#ffcb35"
                          : "#697374"
                      }
                      strokeWidth={i % 5 === 0 ? 5 : 3}
                    />
                  ))}
                  <path
                    d="M117 66L120 17L123 66Z"
                    fill="#ff613b"
                    transform={`rotate(${r.progress * 156 - 78} 120 114)`}
                  />
                  <path d="M66 104Q77 53 120 53T174 104" fill="#080d10" />
                  <text x="120" y="93" fill="currentColor" textAnchor="middle">
                    {Math.round(r.progress * 100)}%
                  </text>
                </svg>
              </>
            )}
          </div>
          {r.boost > 0 && (
            <b key={beerCount} className={s.float}>
              ×2
            </b>
          )}
        </>
      )}
      {phase === "run" && r.ending > 0 && (
        <div className={s.finale} data-crushed={r.ending >= 1.93}>
          {r.ending < 1.93
            ? "99% · ЕЩЁ САНТИМЕТР…"
            : r.ending < 3.05
              ? "СТРАХУЙ, БЛЯ!"
              : "«Погоди, я снимаю!»"}
        </div>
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
          Для зала нужен WebGL 2. Открой сайт в Safari с включённой 3D-графикой.
        </div>
      )}
      {phase === "result" && (
        <>
          <div className={s.title}>
            <h2>
              СОТКА <i>ПОБЕДИЛА</i>
            </h2>
          </div>
          <div className={s.end}>
            <strong>
              Даня выжал 80 кг.
              <br />
              100 кг выжали Даню.
            </strong>
            <p>
              До 80 кг за {r.time80} с · Пива выпито {r.beers}
            </p>
            <small>Личный рекорд до 80 кг · {record} с</small>
            <button type="button" className={s.cta} onClick={start}>
              Ещё раз
            </button>
            <button type="button" className={s.retry} onClick={back}>
              В меню
            </button>
          </div>
        </>
      )}
    </section>
  );
}
