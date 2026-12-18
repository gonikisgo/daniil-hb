import { useState } from "react";
import styles from "./App.module.css";
import { Memorial } from "./Memorial";
import { mediaUrl } from "./mediaUrl";
import { SpamAds } from "./SpamAds";
import { useNavigation } from "./navigation";

export function App() {
  const nav = useNavigation();
  const [stage, setStage] = useState<"ready" | "holding">("ready");
  function cancel() {
    setStage((current) => (current === "holding" ? "ready" : current));
  }
  return (
    <main className={styles.screen}>
      {nav.page !== "intro" ? (
        <>
          <Memorial nav={nav} />
          {nav.page === "home" ? <SpamAds /> : null}
        </>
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
