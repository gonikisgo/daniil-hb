import { expect, it, vi } from "vitest";
import { mediaUrl } from "./mediaUrl";

it("keeps media under the Pages project path", () => {
  vi.stubEnv("BASE_URL", "/daniil-hb/");
  expect(mediaUrl("/audio/intro.mp3")).toBe("/daniil-hb/audio/intro.mp3");
});
