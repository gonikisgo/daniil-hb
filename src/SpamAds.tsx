import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { mediaUrl } from "./mediaUrl";
import type { Section } from "./navigation";
import { RickRoll } from "./RickRoll";
import styles from "./SpamAds.module.css";
import { pauseAds, play, playScreamer } from "./sounds";

// Generated spam-ad photos (thumbnails under public/images/spam).
const SPAM_PHOTOS = [
  "images/spam/anna.jpg",
  "images/spam/larisa.jpg",
  "images/spam/money.jpg",
  "images/spam/car.jpg",
  "images/spam/gift.jpg",
  "images/spam/watch.jpg",
  "images/spam/roses.jpg",
  "images/spam/cocktail.jpg",
  "images/spam/vera.jpg",
  "images/spam/rita.jpg",
  "images/spam/oksana.jpg",
];

export const AD_TEXTS = [
  "Анна в 3 км от вас желает поразвлечься 😏",
  "Лариса из Одессы ищет мужика с тачкой и баблом! 💰",
  "СРОЧНО! Твоя бывшая всё ещё здесь. Вернись — у неё кот и пельмени 🥟",
  "Горячие шлюхи твоего района! 200 метров от тебя, прямо сейчас 🥵",
  "Ёбать-колоть, РАСПРОДАЖА! Пивко, чипсы и wife — всё по 100 ₽!!",
  "ВНИМАНИЕ! Ты 1 000 000-й посетитель. Забери халяву: 5000 ₽ на карту 💸",
  "Твоя посылка из Китая застряла на таможне. Оплати 300 ₽ или отдашь ключи от квартиры 📦",
  "Тётя Валя зовёт в баню. Обещала веник и пивка. Приходи один 🍺",
  "ЖМИ, если хочешь трахнуть гендиректора. Бесплатно и без СМС 🔥",
  "Твоя жена узнаёт про эту вкладку. Закрой скорее, она уже идёт! 🙈",
  "Аноним звонит тебе в 3 часа ночи. Возьми трубку — это судьба 💔",
  "Фото Петьки из тренажёрки — 99 ₽/мес. Отмена, как его обещания 🏋️",
  "Твоя мама онлайн и листает эту страницу. Веди себя прилично!",
  "ТРАХАЙ-КАЗНО: госпрограмма поддержки рождаемости. Успей до конца года!",
  "Сосед сверху стучит по трубе. Он тоже хочет поразвлечься 🥁",
  "Бесплатный сыр только в мышеловке, а ты — в моей постели 🧀",
  "Твой вайфай взломан! Смотрят, как ты смотришь порно. Смени пароль, пёс!",
  "Подписка на фото Вована из качалки — 300 ₽/мес. Оплата картой мамы 💳",
  "СРОЧНО! Твоя очередь в ЖЭКе. Возьми талон, пока не отшибли 🔢",
  "Аноним дарит тебе пивка и два места в бане. Забери до полуночи! 🍺",
  "Жена ставит лайки подруге Петьки. Проверь её телефон, пока не поздно 📱",
  "Халява только для халявщиц: 100 ₽ за то, что покричишь в микрофон 🎤",
  "КАЧАЛКА ДОМА: бицепс за 3 дня, иначе вернём настроение 💪",
  "СНОУБОРД ЗА 999 ₽: гора ждёт, диван зовёт 🏂",
  "КУРСЫ СНОУБОРДИНГА: научим падать так, что весь склон будет аплодировать!",
  "ПРОТЕИН ОТ JIM: мышцы сами просят добавку 🥛",
];

export const TITLE_TEXTS = [
  "AnnA_3км.exe",
  "твоя_бывшая.exe",
  "халява_1млн.exe",
  "посылка_из_Китая.exe",
  "баня_тёти_Вали.exe",
  "жена_не_узнает.exe",
  "только_для_своих.exe",
  "бесплатный_сыр.exe",
  "Петька_из_качалки.exe",
  "Аноним_3часа.exe",
  "ЖЭК_талон.exe",
  "вайфай_взломан.exe",
  "мама_онлайн.exe",
  "госпрограмма.exe",
];

// First cross click: pleading, second one: offended, third one: finally closed.
export const BEG_TEXTS = [
  "Эй, не уходи!! 😭",
  "Зачем?! Ты же мой единственный клиент 😢",
  "Останься, я дам тебе скидку! 🙏",
  "Ну пожалуйста, ну один разик! 🥺",
];

export const ANGRY_TEXTS = [
  "Сколько можно?! Два клика не сделал?! 😤",
  "Ты вообще умеешь нажимать?! 🖱️",
  "Ладно, закрывай, я всё равно надоем! 😏",
];

export const CTA_TEXT = "ЖМИ СЮДА — БЕСПЛАТНО 🆓";

// One window of the swarm is a trap: its button leads to the classic.
const RICK_URL = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
const RICK_INDEX = 3;

// Real landing pages under public/spam, so the buttons lead somewhere.
export const SPAM_LINKS = [
  "banya",
  "girls",
  "halyava",
  "crypto",
  "ipoteka",
  "tabletki",
  "kazino",
  "magazin",
  "podpiska",
  "lotereya",
  "gym",
  "snow",
] as const;

export const INITIAL_COUNT = 8;
const STORE_KEY = "daniil-hb.spam.v2";
const shapes = ["small", "medium", "wide", "tall"] as const;
type Mode = "normal" | "min" | "max";
type Ad = {
  id: number;
  kind: "initial" | Section;
  shape: (typeof shapes)[number];
  title: string;
  photo: string;
  text: string;
  link: string;
  drift: number;
  blinkDur: number;
  blinkPhase: number;
  tone: number;
  x: number;
  y: number;
  z: number;
  mode: Mode;
  pending: boolean;
  stubborn: boolean;
  clicks: number;
  screamer: boolean;
  rick: boolean;
};
type State = { run: number; ads: Ad[]; seen: Section[] };
const themes = {
  gym: {
    text: AD_TEXTS[22],
    title: "Петька_из_качалки.exe",
    photo: "images/spam/gym.jpg",
    link: "gym",
  },
  sleep: {
    text: AD_TEXTS[10],
    title: "Аноним_3часа.exe",
    photo: "images/spam/anna.jpg",
    link: "girls",
  },
  slot: {
    text: AD_TEXTS[5],
    title: "халява_1млн.exe",
    photo: "images/spam/money.jpg",
    link: "kazino",
  },
  slope: {
    text: AD_TEXTS[23],
    title: "сноуборд.exe",
    photo: "images/spam/snow.jpg",
    link: "snow",
  },
} satisfies Partial<
  Record<Section, Pick<Ad, "text" | "title" | "photo" | "link">>
>;

function shuffle<T>(values: readonly T[]) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
function position() {
  return { x: Math.random() * 100, y: Math.random() * 100 };
}
function windowDefaults(id: number) {
  return {
    id,
    z: id,
    mode: "normal" as const,
    pending: true,
    clicks: 0,
    stubborn: false,
    screamer: false,
    rick: false,
    drift: 6.5 + Math.random() * 4.5,
    blinkDur: 0.8 + Math.random() * 0.9,
    blinkPhase: Math.random() * 2,
    tone: id % 4,
    ...position(),
  };
}
function initialAds(): Ad[] {
  const reserved = Object.values(themes);
  const titles = shuffle(
    TITLE_TEXTS.filter(
      (title) => !reserved.some((theme) => theme.title === title),
    ),
  );
  const photos = shuffle(
    SPAM_PHOTOS.filter(
      (photo) => !reserved.some((theme) => theme.photo === photo),
    ),
  );
  const links = shuffle(
    SPAM_LINKS.filter((link) => !reserved.some((theme) => theme.link === link)),
  );
  const texts = shuffle(
    AD_TEXTS.filter((text) => !reserved.some((theme) => theme.text === text)),
  );
  const sizes = shuffle([...shapes, ...shapes]);
  const [first, second, screamer] = shuffle(
    texts
      .slice(0, INITIAL_COUNT)
      .map((_, i) => i)
      .filter((i) => i !== RICK_INDEX),
  );
  return texts.slice(0, INITIAL_COUNT).map((text, index) => ({
    ...windowDefaults(index + 1),
    kind: "initial",
    shape: sizes[index],
    title: titles[index],
    photo: photos[index],
    link: links[index],
    text,
    stubborn: index === first || index === second,
    screamer: index === screamer,
    rick: index === RICK_INDEX,
  }));
}
let fallback: State | undefined;
function read(run: number): State | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) ?? "null");
    if (
      saved?.run === run &&
      Array.isArray(saved.ads) &&
      Array.isArray(saved.seen)
    )
      return saved;
  } catch {
    /* Storage unavailable. */
  }
  return fallback?.run === run ? fallback : undefined;
}
function save(state: State) {
  fallback = state;
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch {
    /* Keep the in-memory copy. */
  }
}

function loadAds(
  run: number,
  visited: Section[],
  giftReceived: boolean,
): State {
  if (giftReceived) return { run, ads: [], seen: [...visited] };
  let state = read(run);
  if (!state) {
    // Preserve dismissed windows when upgrading from tab-only storage.
    let ads: Ad[] | undefined;
    try {
      const old = JSON.parse(
        sessionStorage.getItem("daniil-hb.spam.v1") ?? "null",
      );
      if (old?.run === run && Array.isArray(old.ads)) {
        ads = old.ads
          .filter((ad: Ad) => ad.kind === "initial")
          .map((ad: Ad) => ({
            ...ad,
            ...position(),
            mode: "normal",
            pending: false,
            screamer: ad.screamer && !ad.rick,
          }));
      }
    } catch {
      /* No earlier session. */
    }
    return { run, ads: ads ?? initialAds(), seen: [...visited] };
  }
  for (const section of visited) {
    if (state.seen.includes(section) || !(section in themes)) continue;
    const ad: Ad = {
      ...windowDefaults(
        INITIAL_COUNT + Object.keys(themes).indexOf(section) + 1,
      ),
      ...themes[section as keyof typeof themes],
      kind: section,
      shape: "wide",
      x: 50,
      y: 82,
    };
    state = { run, ads: [...state.ads, ad], seen: [...state.seen, section] };
  }
  return state;
}

type Props = {
  run: number;
  visited: Section[];
  giftReceived: boolean;
  paused: boolean;
  rickOpen: boolean;
  openRick: () => void;
  closeRick: () => void;
  onBlocked: (blocked: boolean) => void;
};
export function SpamAds({
  run,
  visited,
  giftReceived,
  paused,
  rickOpen,
  openRick,
  closeRick,
  onBlocked,
}: Props) {
  const [state, setState] = useState(() => loadAds(run, visited, giftReceived));
  const [appearing, setAppearing] = useState<number>();
  const [dodging, setDodging] = useState<number>();
  const ads = state.ads;
  const blocked = !giftReceived && (ads.length > 0 || rickOpen);
  useLayoutEffect(() => onBlocked(blocked), [onBlocked, blocked]);
  useLayoutEffect(() => {
    if (giftReceived) save({ run, ads: [], seen: [...visited] });
    else save(state);
  }, [state, run, giftReceived, visited]);
  useEffect(() => {
    function restore() {
      const saved = read(run);
      if (saved) setState(saved);
      setDodging(undefined);
      setAppearing(undefined);
    }
    function sync(event: StorageEvent) {
      if (event.key === STORE_KEY && event.newValue !== JSON.stringify(state))
        restore();
    }
    window.addEventListener("pageshow", restore);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("storage", sync);
    };
  }, [run, state]);

  useLayoutEffect(() => {
    if (!paused) return;
    pauseAds(true);
    return () => pauseAds(false);
  }, [paused]);

  const next = ads.find((ad) => ad.pending);
  const frozen = paused || rickOpen || giftReceived;
  useEffect(() => {
    if (frozen || !next) return;
    const timer = setTimeout(
      () => {
        play("open", true);
        setAppearing(next.id);
        setState((prev) => ({
          ...prev,
          ads: prev.ads.map((ad) =>
            ad.id === next.id ? { ...ad, pending: false } : ad,
          ),
        }));
      },
      next.kind !== "initial" ? 0 : next.id === 1 ? 1700 : 220,
    );
    return () => clearTimeout(timer);
  }, [next, frozen]);
  const update = useCallback((id: number, changes: Partial<Ad>) => {
    setState((prev) => {
      const z = 1 + Math.max(0, ...prev.ads.map((a) => a.z));
      return {
        ...prev,
        ads: prev.ads.map((ad) =>
          ad.id === id ? { ...ad, ...changes, z } : ad,
        ),
      };
    });
  }, []);
  const expanded = ads.some((ad) => ad.mode === "max");
  useEffect(() => {
    if (frozen || expanded || next || ads.length < 2) return;
    const timer = setTimeout(() => update(shuffle(ads)[0].id, {}), 4000);
    return () => clearTimeout(timer);
  }, [ads, frozen, expanded, next, update]);
  function remove(id: number) {
    const result = { ...state, ads: ads.filter((ad) => ad.id !== id) };
    save(result);
    setState(result);
  }
  function onCross(ad: Ad) {
    if (ad.stubborn && ad.clicks < 2) {
      play("ding", true);
      if (ad.clicks === 1) play("ready", true);
      setDodging(ad.id);
      update(ad.id, {
        ...position(),
        clicks: ad.clicks + 1,
        mode: "normal",
        text: shuffle(ad.clicks === 0 ? BEG_TEXTS : ANGRY_TEXTS)[0],
      });
      return;
    }
    if (ad.screamer) playScreamer();
    else play("close", true);
    remove(ad.id);
  }
  if (giftReceived) return null;
  return (
    <div className={styles.layer} data-blocked={blocked} data-paused={paused}>
      <div className={styles.stage} inert={rickOpen}>
        {ads
          .filter((ad) => !ad.pending)
          .map((ad) => (
            <div
              key={ad.id}
              data-spam=""
              data-kind={ad.kind}
              data-shape={ad.shape}
              data-mode={ad.mode}
              data-enter={ad.id === appearing}
              data-defied={ad.clicks || undefined}
              data-dodging={ad.id === dodging}
              className={styles.ad}
              onPointerDown={() => update(ad.id, {})}
              style={{
                left: `${ad.x}%`,
                top: `${ad.y}%`,
                translate: `-${ad.x}% -${ad.y}%`,
                zIndex: ad.z,
              }}
            >
              <div
                className={styles.win}
                style={{ animationDuration: `${ad.drift}s` }}
                data-tone={ad.tone}
              >
                <div className={styles.titlebar}>
                  <span className={styles.title}>{ad.title}</span>
                  <span className={styles.winbtns}>
                    <button
                      type="button"
                      className={styles.winbtn}
                      aria-label={
                        ad.mode === "min" ? "Восстановить" : "Свернуть"
                      }
                      onClick={() =>
                        update(ad.id, {
                          mode: ad.mode === "min" ? "normal" : "min",
                        })
                      }
                    >
                      <span
                        aria-hidden="true"
                        className={
                          ad.mode === "min" ? styles.restore : styles.minimize
                        }
                      />
                    </button>
                    <button
                      type="button"
                      className={styles.winbtn}
                      aria-label={
                        ad.mode === "max" ? "Восстановить" : "Развернуть"
                      }
                      onClick={() =>
                        update(ad.id, {
                          mode: ad.mode === "max" ? "normal" : "max",
                        })
                      }
                    >
                      <span
                        aria-hidden="true"
                        className={
                          ad.mode === "max" ? styles.restore : styles.maximize
                        }
                      />
                    </button>
                    <button
                      type="button"
                      data-ad={ad.id}
                      className={styles.winbtn}
                      aria-label="Закрыть рекламу"
                      onClick={() => onCross(ad)}
                    >
                      <span aria-hidden="true" className={styles.cross} />
                    </button>
                  </span>
                </div>
                <div className={styles.body} hidden={ad.mode === "min"}>
                  <div className={styles.row}>
                    <img
                      className={styles.photo}
                      src={mediaUrl(ad.photo)}
                      alt=""
                      draggable={false}
                    />
                    <p className={styles.text}>{ad.text}</p>
                  </div>
                  <a
                    className={styles.cta}
                    href={ad.rick ? RICK_URL : mediaUrl(`spam/${ad.link}.html`)}
                    onClick={(event) => {
                      if (ad.rick) {
                        event.preventDefault();
                        openRick();
                      }
                      play("click", true);
                      remove(ad.id);
                    }}
                    style={{
                      animationDuration: `${ad.blinkDur}s`,
                      animationDelay: `${-ad.blinkPhase}s`,
                    }}
                  >
                    {CTA_TEXT}
                  </a>
                </div>
              </div>
            </div>
          ))}
      </div>
      {rickOpen && <RickRoll paused={paused} onDone={closeRick} />}
    </div>
  );
}
