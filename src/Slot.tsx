import { type PointerEvent, useEffect, useRef, useState } from "react";
import { saveRound, type useNavigation } from "./navigation";
import s from "./Slot.module.css";

const symbols = ["🍒", "🍋", "💎", "🔔", "🍇", "7"];
const combinations = [
  [0, 3, 1],
  [2, 4, 0],
  [5, 5, 3],
  [5, 5, 5],
];
const messages = [
  "Тяни рычаг вниз ↓",
  "Мимо. Ещё раз?",
  "Да блин, почти!",
  "Денежный приз!",
];

export function SlotIcon() {
  return (
    <svg className={s.icon} viewBox="0 0 96 88" aria-hidden="true">
      <path d="M75 58H87V24" fill="none" stroke="#f6c682" strokeWidth="6" />
      <circle cx="87" cy="21" r="8" fill="#ff383a" />
      <circle cx="85" cy="18" r="2" fill="white" />
      <rect
        x="7"
        y="12"
        width="69"
        height="70"
        rx="9"
        fill="#9e1120"
        stroke="#ffca65"
        strokeWidth="4"
      />
      <path
        d="M15 25Q40 -11 68 25"
        fill="#57101f"
        stroke="#ffd889"
        strokeWidth="4"
      />
      <rect x="13" y="31" width="57" height="28" rx="3" fill="#fff3d4" />
      <path d="M32 31v28m19-28v28" stroke="#995823" />
      <text
        x="15"
        y="54"
        fontSize="25"
        letterSpacing="5"
        fontWeight="900"
        fill="#bd1325"
      >
        777
      </text>
      <path
        d="M21 71H62"
        stroke="#ffdf91"
        strokeWidth="6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function reel(round: number, column: number) {
  const result = combinations[round][column];
  const previous = combinations[Math.max(0, round - 1)][column];
  return [
    previous,
    ...Array.from(
      { length: 12 + column * 3 },
      (_, i) => (i + column + 1) % symbols.length,
    ),
    result,
  ];
}

export function Slot({ nav }: { nav: ReturnType<typeof useNavigation> }) {
  const [round, setRound] = useState(nav.progress.round);
  const [rolling, setRolling] = useState(false);
  const [pull, setPull] = useState(0);
  const start = useRef<number | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const prize = nav.page === "prize";
  const won = round === 3 && !rolling;
  useEffect(
    () => () => {
      void audio.current?.close();
      audio.current = null;
    },
    [],
  );
  function sound() {
    try {
      const ctx = audio.current ?? new AudioContext();
      audio.current = ctx;
      void ctx.resume().catch(() => {});
      function tone(frequency: number, delay: number, len: number) {
        const osc = ctx.createOscillator(),
          gain = ctx.createGain(),
          t = ctx.currentTime + delay;
        osc.frequency.value = frequency;
        gain.gain.setValueAtTime(0.055, t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + len);
      }
      for (let i = 0; i < 20; i++) tone(320 + (i % 3) * 70, i * 0.065, 0.04);
      [1, 1.35, 1.7].forEach((t) => {
        tone(135, t, 0.2);
      });
      if (round === 2)
        [523, 659, 784, 1047].forEach((f, i) => {
          tone(f, 1.75 + i * 0.12, 0.48);
        });
    } catch {
      /* The machine also works without sound. */
    }
  }
  function spin() {
    if (rolling || won) return;
    sound();
    setRolling(true);
    setRound(round + 1);
    saveRound(round + 1);
  }
  useEffect(() => {
    if (!rolling) return;
    const timer = setTimeout(() => setRolling(false), 1800);
    return () => clearTimeout(timer);
  }, [rolling]);
  function move(e: PointerEvent<HTMLButtonElement>) {
    if (
      start.current === null ||
      !e.currentTarget.hasPointerCapture(e.pointerId)
    )
      return;
    const distance = e.currentTarget.clientHeight * 0.64;
    const amount = Math.max(
      0,
      Math.min(1, (e.clientY - start.current) / distance),
    );
    setPull(amount);
    if (amount >= 1) {
      start.current = null;
      spin();
      setPull(0);
    }
  }
  function release() {
    start.current = null;
    setPull(0);
  }
  return (
    <section className={s.room} aria-label="Однорукий бандит">
      <header>
        <button type="button" onClick={nav.back} aria-label="Назад">
          ‹
        </button>
        <span>ДАНЯ • КАЗИНО</span>
      </header>
      {prize ? (
        <div className={s.prize}>
          <div className={s.bird} role="img" aria-label="Демо вместо кружка">
            🐦<span>💩</span>
          </div>
          <h1>Вас обосрала птица.</h1>
          <p>Это к деньгам!</p>
          <button type="button" className={s.action} onClick={nav.back}>
            К автомату
          </button>
        </div>
      ) : (
        <div className={s.stage}>
          <div className={s.cabinet} data-won={won}>
            <div className={s.crown}>
              <i>★ ★ ★</i>
              <h1>JACKPOT</h1>
              <small>ДЕНЕЖНЫЙ ПРИЗ</small>
            </div>
            <div className={s.lights} />
            <div
              className={s.window}
              role="img"
              aria-label={
                rolling
                  ? "Крутятся барабаны"
                  : combinations[round].map((id) => symbols[id]).join(" ")
              }
            >
              {[0, 1, 2].map((col) => (
                <div key={col} className={s.reel}>
                  <div
                    key={round}
                    className={rolling ? s.rolling : s.strip}
                    style={{ animationDuration: `${1 + col * 0.35}s` }}
                  >
                    {reel(round, col).map((id, i) => (
                      // biome-ignore lint/suspicious/noArrayIndexKey: Reel positions are fixed for the duration of a spin.
                      <span key={`${col}-${i}-${id}`}>{symbols[id]}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className={s.lights} />
            <div className={s.display} role="status">
              {rolling ? "Крутим…" : messages[round]}
            </div>
            <div className={s.panel}>
              <div className={s.counter}>
                ПОПЫТКА<strong>{round} / 3</strong>
              </div>
              <button
                type="button"
                className={s.action}
                disabled={rolling}
                onClick={() => (won ? nav.push("prize") : spin())}
              >
                {won ? "Забрать деньги" : rolling ? "•••" : "Крутить"}
              </button>
            </div>
            <div className={s.tray} />
            <button
              type="button"
              aria-label="Потянуть рычаг"
              className={s.lever}
              disabled={rolling || won}
              onPointerDown={(e) => {
                if (!e.isPrimary || e.button !== 0) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                start.current = e.clientY;
              }}
              onPointerMove={move}
              onPointerUp={release}
              onPointerCancel={release}
              onLostPointerCapture={release}
              onClick={(e) => {
                if (e.detail === 0) spin();
              }}
            >
              <i
                style={{
                  top: `${pull * 64}%`,
                  transition: pull ? "none" : undefined,
                }}
              />
            </button>
          </div>
          {won && (
            <button
              type="button"
              className={s.replay}
              onClick={() => {
                setRound(0);
                saveRound(0);
              }}
            >
              Сыграть ещё раз
            </button>
          )}
        </div>
      )}
    </section>
  );
}
