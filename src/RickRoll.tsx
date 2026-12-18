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
export function RickRoll({ onDone }: { onDone: () => void }) {
  const done = useRef(onDone);
  done.current = onDone;
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const stop = startFunk();
    const timers = [
      setTimeout(() => setStage(1), 3000),
      setTimeout(() => setStage(2), 6500),
      setTimeout(() => setStage(3), 9000),
      setTimeout(() => done.current(), 10000),
    ];
    return () => {
      timers.forEach(clearTimeout);
      stop();
    };
  }, []);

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
