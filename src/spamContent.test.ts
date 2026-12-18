import { expect, it } from "vitest";
import {
  AD_TEXTS,
  ANGRY_TEXTS,
  BEG_TEXTS,
  CTA_TEXT,
  TITLE_TEXTS,
} from "./SpamAds";

// Real people around the site must not end up in the joke spam copy.
const FORBIDDEN_NAMES = [
  "мария",
  "маша",
  "даша",
  "дарья",
  "юля",
  "юлия",
  "никиа",
  "назар",
  "валера",
  "катя",
  "настя",
  "анастасия",
  "катерина",
];

it("keeps real names out of the spam copy", () => {
  const all = [
    ...AD_TEXTS,
    ...TITLE_TEXTS,
    ...BEG_TEXTS,
    ...ANGRY_TEXTS,
    CTA_TEXT,
  ];
  for (const text of all) {
    const lower = text.toLowerCase();
    for (const name of FORBIDDEN_NAMES) {
      expect(lower.includes(name), `${text} contains «${name}»`).toBe(false);
    }
  }
});
