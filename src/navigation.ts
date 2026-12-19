import { useEffect, useState } from "react";
import { play } from "./sounds";

export const sections = ["sleep", "slot", "slope", "gym"] as const;
export type Section = (typeof sections)[number];
type Page =
  | "intro"
  | "home"
  | "rick"
  | "settings"
  | "slot"
  | "slope"
  | "gym"
  | "flight"
  | "prize"
  | "sleep"
  | "note"
  | number;
type Entry = { page: Page; run: number; depth: number; overRick?: boolean };
type Progress = {
  run: number;
  started: boolean;
  giftReceived: boolean;
  last: "home" | "sleep" | "slot" | "slope" | "gym";
  best: number;
  gym80Best: number;
  round: number;
  visited: Section[];
  completed: Section[];
};
const key = "daniil-hb.progress.v1";
function empty(): Progress {
  return {
    run: Date.now(),
    started: false,
    giftReceived: false,
    round: 0,
    best: 0,
    gym80Best: 0,
    last: "home",
    visited: [],
    completed: [],
  };
}
function read(): Progress {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "null");
    if (saved && Number.isFinite(saved.run) && Array.isArray(saved.visited)) {
      return {
        ...saved,
        giftReceived: saved.giftReceived === true,
        best: Number.isSafeInteger(saved.best) ? saved.best : 0,
        gym80Best:
          Number.isFinite(saved.gym80Best) && saved.gym80Best > 0
            ? saved.gym80Best
            : 0,
        round:
          Number.isSafeInteger(saved.round) && saved.round > 0
            ? saved.round
            : 0,
        // Older versions only recorded opens. They cannot prove a game was finished.
        completed: Array.isArray(saved.completed)
          ? sections.filter((id) => saved.completed.includes(id))
          : [],
        visited: sections.filter((id) => saved.visited.includes(id)),
      };
    }
  } catch {
    /* Private browsing may disable storage. */
  }
  return empty();
}
const progress = read();
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(progress));
  } catch {
    /* Keep the in-memory copy. */
  }
}
export function markCompleted(section: Section) {
  if (progress.completed.includes(section)) return;
  progress.completed.push(section);
  save();
}
export function saveBest(score: number) {
  progress.best = Math.max(score, progress.best);
  save();
  return progress.best;
}
// Time to the last completed lift (80 kg), separate from the previous 100 kg game.
export function saveGymBest(seconds: number) {
  progress.gym80Best =
    progress.gym80Best > 0 ? Math.min(progress.gym80Best, seconds) : seconds;
  save();
  return progress.gym80Best;
}
export function saveRound(round: number) {
  progress.round = round;
  save();
}
// A fresh URL open is a "navigate"; reloads and back/forward are not. The
// birthday card must greet fresh opens, while resume still wins on reload.
function freshNavigate(): boolean {
  // Inside the desktop phone frame only the outer page knows about reloads.
  const [entry] = window.parent.performance.getEntriesByType(
    "navigation",
  ) as PerformanceNavigationTiming[];
  return entry?.type === "navigate";
}

function root(): Entry {
  return {
    page: progress.started && !freshNavigate() ? "home" : "intro",
    run: progress.run,
    depth: 0,
  };
}
function restore(): Entry {
  const state = history.state as Entry | null;
  if (state?.run === progress.run) {
    if (
      state.page === "home" ||
      state.page === "sleep" ||
      state.page === "slot" ||
      state.page === "slope" ||
      state.page === "gym"
    ) {
      progress.last = state.page;
      save();
    }
    return state;
  }
  const entry = root();
  history.replaceState(entry, "");
  if (progress.started && progress.last !== "home") {
    entry.page = progress.last;
    entry.depth = 1;
    history.pushState(entry, "");
  }
  return entry;
}

export function useNavigation() {
  const [entry, setEntry] = useState<Entry>(() =>
    history.state?.run === progress.run ? history.state : root(),
  );
  useEffect(() => {
    save();
    let depth = restore().depth;
    setEntry(() => restore());
    const sync = () => {
      const next = restore();
      // Going back — button or iPhone swipe — gets the Windows click.
      if (next.depth < depth) play("click");
      depth = next.depth;
      setEntry(next);
    };
    function syncReset(event: StorageEvent) {
      if (event.key !== key || !event.newValue) return;
      const updated = read();
      if (updated.run === progress.run) {
        const missing = updated.completed.filter(
          (id) => !progress.completed.includes(id),
        );
        if (missing.length) {
          progress.completed.push(...missing);
          setEntry((current) => ({ ...current }));
        }
        return;
      }
      Object.assign(progress, updated);
      sync();
    }
    window.addEventListener("storage", syncReset);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("storage", syncReset);
      window.removeEventListener("popstate", sync);
    };
  }, []);

  function push(page: Page) {
    if (page === "home") progress.started = true;
    if (page === "flight") progress.giftReceived = true;
    if (
      page === "home" ||
      page === "sleep" ||
      page === "slot" ||
      page === "slope" ||
      page === "gym"
    )
      progress.last = page;
    if (
      (page === "sleep" ||
        page === "slot" ||
        page === "slope" ||
        page === "gym") &&
      !progress.visited.includes(page)
    )
      progress.visited.push(page);
    save();
    const next = {
      run: progress.run,
      page,
      depth: entry.depth + 1,
      overRick: page === "settings" && entry.page === "rick",
    };
    history.pushState(next, "");
    setEntry(next);
  }
  function reset() {
    Object.assign(progress, empty());
    save();
    if (entry.depth) history.go(-entry.depth);
    else setEntry(restore());
  }
  return {
    page: entry.page,
    rickOpen: entry.page === "rick" || entry.overRick === true,
    progress,
    push,
    back: () => history.back(),
    reset,
  };
}
