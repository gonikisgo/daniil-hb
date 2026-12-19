import { useEffect, useRef, useState } from "react";
import styles from "./RickRoll.module.css";
import { startFunk } from "./sounds";

const LINES = [
  "ты нажал на «жми сюда» 😏",
  "приз: танец за тебя 🕺",
  "осталось совсем чуть-чуть ⏳",
  "10 секунд рикролла засчитаны 😌",
];

// The homemade rickroll: ten seconds of fullscreen choreography with a
// synthesized funk track. Title card only — no lyrics, no borrowed video.
export function RickRoll({
  onDone,
  paused,
}: {
  onDone: () => void;
  paused: boolean;
}) {
  const done = useRef(onDone);
  done.current = onDone;
  const [stage, setStage] = useState(0);

  const elapsed = useRef(0);
  useEffect(() => startFunk(), []);
  useEffect(() => {
    if (paused) return;
    const start = performance.now();
    const timers = [3000, 6500, 9000, 10000].map((at, i) =>
      setTimeout(
        () => {
          if (i === 3) done.current();
          else setStage(i + 1);
        },
        Math.max(0, at - elapsed.current),
      ),
    );
    return () => {
      elapsed.current += performance.now() - start;
      timers.forEach(clearTimeout);
    };
  }, [paused]);

  return (
    <div className={styles.show} role="dialog" aria-label="Рикролл">
      <span className={styles.dance}>{stage >= 2 ? "💃" : "🕺"}</span>
      <p className={styles.title}>NEVER GONNA GIVE YOU UP</p>
      <p className={styles.line}>{LINES[stage]}</p>
      <p className={styles.fine}>это был рикролл без авторских прав</p>
      <button
        type="button"
        className={styles.skip}
        aria-label="Пропустить"
        onClick={() => done.current()}
      >
        ✕
      </button>
    </div>
  );
}
