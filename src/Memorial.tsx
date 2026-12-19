import { lazy, Suspense, useLayoutEffect, useRef, useState } from "react";
import { Billiard } from "./Billiard";
import { Flight } from "./Flight";
import styles from "./Memorial.module.css";
import { mediaUrl } from "./mediaUrl";
import { sections, type useNavigation } from "./navigation";
import { Slot, SlotIcon } from "./Slot";
import { SpamAds } from "./SpamAds";
import { play } from "./sounds";

const Slope = lazy(() => import("./slope/Slope"));
const Gym = lazy(() => import("./gym/Gym"));
export function Memorial({ nav }: { nav: ReturnType<typeof useNavigation> }) {
  const { page, progress, push, back, reset } = nav;
  const open = page !== "home" && page !== "settings" && page !== "rick";
  const [blocked, setBlocked] = useState(true);
  const unlocked = progress.completed.length === sections.length;
  const [replay, setReplay] = useState(false);
  const pending = unlocked && (!progress.giftReceived || replay);
  useLayoutEffect(() => {
    if (page !== "home") setReplay(false);
  }, [page]);
  const sleepDone = progress.completed.includes("sleep");
  const settings = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    if (page === "settings") settings.current?.showModal();
    else settings.current?.close();
  }, [page]);
  return (
    <>
      <section inert={open} className={styles.scene} aria-label="На память">
        <div className={styles.frame}>
          <img
            src={mediaUrl("wallpaper.jpg")}
            alt="Портрет Даниила с чёрной лентой, свечами и гвоздиками"
            draggable={false}
          />
          <i className={styles.glow} />
          <i className={styles.glow} />
        </div>
        <div className={styles.menu}>
          <button
            type="button"
            disabled={blocked || pending}
            aria-label="Спи спокойно"
            className={styles.sleep}
            aria-description={sleepDone ? "Пройдено" : undefined}
            data-visited={sleepDone}
            onClick={() => {
              play("click");
              push("sleep");
            }}
          >
            <img
              className={styles.head}
              src={mediaUrl("sleep/icon.jpg")}
              alt=""
              draggable={false}
            />
            <i aria-hidden="true">Zzz</i>
            <span>Спи спокойно</span>
            {sleepDone && <b aria-hidden="true">✓</b>}
          </button>
          <button
            type="button"
            disabled={blocked || pending}
            className={`${styles.sleep} ${styles.casino}`}
            aria-label="Сорвать куш"
            data-visited={progress.completed.includes("slot")}
            onClick={() => {
              play("click");
              push("slot");
            }}
          >
            <SlotIcon />
            <span>Сорвать куш</span>
            {progress.completed.includes("slot") && <b aria-hidden="true">✓</b>}
          </button>
          <button
            type="button"
            disabled={blocked || pending}
            className={`${styles.sleep} ${styles.slope}`}
            aria-label="Держи моё пиво"
            data-visited={progress.completed.includes("slope")}
            onClick={() => push("slope")}
          >
            <img src={mediaUrl("slope/icon.webp")} alt="" />
            <span>Держи моё пиво</span>
            {progress.completed.includes("slope") && (
              <b aria-hidden="true">✓</b>
            )}
          </button>
          <button
            type="button"
            disabled={blocked || pending}
            className={`${styles.sleep} ${styles.gym}`}
            aria-label="Жим 100 кг"
            data-visited={progress.completed.includes("gym")}
            onClick={() => {
              play("click");
              push("gym");
            }}
          >
            <img src={mediaUrl("gym-bar.webp")} alt="" draggable={false} />
            <span>Жим 100 кг</span>
            {progress.completed.includes("gym") && <b aria-hidden="true">✓</b>}
          </button>
        </div>
        {unlocked && !pending && !open && (
          <button
            type="button"
            className={styles.replay}
            onClick={() => setReplay(true)}
          >
            ✈ Повторить полёт
          </button>
        )}
        {!open && !pending && (
          <SpamAds
            key={progress.run}
            run={progress.run}
            visited={progress.visited}
            giftReceived={progress.giftReceived}
            rickOpen={nav.rickOpen}
            openRick={() => push("rick")}
            closeRick={back}
            paused={page === "settings"}
            onBlocked={setBlocked}
          />
        )}
        <button
          type="button"
          className={styles.progress}
          aria-label="Прогресс и настройки"
          onClick={() => push("settings")}
        >
          <span>
            ✓ {progress.completed.length}/{sections.length}
          </span>{" "}
          ⚙
        </button>
        <dialog
          ref={settings}
          className={styles.settings}
          aria-label="Прогресс"
          onCancel={(e) => {
            e.preventDefault();
            back();
          }}
        >
          <h2>
            Пройдено {progress.completed.length} из {sections.length}
          </h2>
          <p>Если начать заново, все отметки сотрутся на этом устройстве.</p>
          <button type="button" onClick={back}>
            Продолжить
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm("Сбросить прогресс и вернуться к открытке?"))
                reset();
            }}
          >
            Начать заново
          </button>
        </dialog>
      </section>
      {(page === "flight" || (page === "home" && pending)) && (
        <Flight key={progress.run} nav={nav} />
      )}
      {page === "flight" ? null : page === "slope" ? (
        <Suspense
          fallback={<div className={styles.loading}>Готовим склон…</div>}
        >
          <Slope back={back} best={progress.best} />
        </Suspense>
      ) : page === "gym" ? (
        <Suspense
          fallback={<div className={styles.loading}>Разогреваем штангу…</div>}
        >
          <Gym back={back} best={progress.gym80Best} />
        </Suspense>
      ) : page === "slot" || page === "prize" ? (
        <Slot nav={nav} />
      ) : (
        open && <Billiard nav={nav} />
      )}
    </>
  );
}
