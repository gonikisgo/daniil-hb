import { useLayoutEffect, useState } from "react";
import styles from "./App.module.css";
import { edgesOf, paintBars } from "./bars";
import { Memorial } from "./Memorial";
import { mediaUrl } from "./mediaUrl";
import { useNavigation } from "./navigation";

export function App() {
  const nav = useNavigation();
  const [stage, setStage] = useState<"ready" | "holding">("ready");
  useLayoutEffect(() => paintBars(edgesOf(nav.page)), [nav.page]);
  function cancel() {
    setStage((current) => (current === "holding" ? "ready" : current));
  }
  return (
    <main className={styles.screen}>
      <i className={styles.edge} aria-hidden="true" />
      <i className={styles.edge} aria-hidden="true" />
      {nav.page !== "intro" ? (
        <Memorial nav={nav} />
      ) : (
        <button
          type="button"
          className={styles.card}
          data-stage={stage}
          onPointerDown={(event) => {
            if (!event.isPrimary || event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            setStage("holding");
          }}
          onPointerUp={(event) => {
            if (event.isPrimary) cancel();
          }}
          onPointerCancel={(event) => {
            if (event.isPrimary) cancel();
          }}
          onLostPointerCapture={(event) => {
            if (event.isPrimary) cancel();
          }}
          onContextMenu={(event) => event.preventDefault()}
          onKeyDown={(event) => {
            if (event.key === " " || event.key === "Enter") setStage("holding");
          }}
          onKeyUp={(event) => {
            if (event.key === " " || event.key === "Enter") cancel();
          }}
          onBlur={cancel}
          onTransitionEnd={(event) => {
            if (
              event.target === event.currentTarget &&
              event.propertyName === "opacity" &&
              stage === "holding"
            ) {
              setStage("ready");
              nav.push("home");
            }
          }}
        >
          <img
            src={mediaUrl("opening.jpg")}
            alt="Открытка Даниилу от Назара и Никиты"
            draggable={false}
          />
          <span>Зажми экран</span>
        </button>
      )}
    </main>
  );
}
