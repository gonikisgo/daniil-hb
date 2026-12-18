import { expect, test } from "@playwright/test";
import { INITIAL_COUNT } from "../src/SpamAds";

test("spam ads float over the memorial and respawn at the bottom every 30 s", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("./");
  const image = page.getByRole("img");
  await image.evaluate((img: HTMLImageElement) => img.decode());
  const card = page.getByRole("button", { name: /Зажми экран/ });
  await page.mouse.move(195, 421);
  await page.mouse.down();
  await expect(card).toHaveCount(0, { timeout: 3000 });
  await page.mouse.up();

  const ads = page.locator("[data-spam]");
  const closes = page.getByRole("button", { name: "Закрыть рекламу" });
  await expect(ads).toHaveCount(INITIAL_COUNT);

  // Nothing respawns while at least one initial ad is still open.
  await page.clock.runFor(60_000);
  await expect(ads).toHaveCount(INITIAL_COUNT);

  // The windows drift and may overlap, so close them directly. A couple of
  // them dodge two cross clicks before closing; the rest close at once.
  // Only the initial swarm is closed here: clearing its last window also
  // spawns the bottom popup, so total counts would shift mid-loop. Poll the
  // count instead of reading it right after the click: React may not have
  // committed yet.
  const initials = page.locator("[data-kind='initial']");
  for (let i = 0; i < INITIAL_COUNT; i++) {
    const before = await initials.count();
    const cross = initials
      .first()
      .getByRole("button", { name: "Закрыть рекламу" });
    for (let click = 0; click < 3; click++) {
      await cross.dispatchEvent("click");
      try {
        await expect
          .poll(async () => await initials.count(), { timeout: 1_000 })
          .toBe(before - 1);
        break;
      } catch {
        // this click dodged; click again
      }
    }
  }
  // The bottom popup joins the moment the swarm is cleared…
  await expect(ads).toHaveCount(1);
  const viewport = page.viewportSize();
  const box = await ads.first().boundingBox();
  expect(viewport).not.toBeNull();
  expect(box).not.toBeNull();
  if (viewport && box) {
    // Tall vertical windows reach higher up; the bottom edge is what counts.
    expect(box.y).toBeGreaterThan(viewport.height * 0.4);
    expect(box.y + box.height).toBeGreaterThanOrEqual(viewport.height * 0.75);
  }

  // …closing it arms the next one for 30 s later, and nothing stacks up
  // while it stays open.
  await closes.first().dispatchEvent("click");
  await expect(ads).toHaveCount(0);
  await page.clock.runFor(29_000);
  await expect(ads).toHaveCount(0);
  await page.clock.runFor(1_000);
  await expect(ads).toHaveCount(1);
  await page.clock.runFor(60_000);
  await expect(ads).toHaveCount(1);
});

test("on a desktop window the swarm stays over the phone-shaped column", async ({
  page,
}) => {
  await page.goto("./");
  const image = page.getByRole("img");
  await image.evaluate((img: HTMLImageElement) => img.decode());
  const card = page.getByRole("button", { name: /Зажми экран/ });
  // The page still starts at the iPhone viewport; hold there, then go desktop.
  await page.mouse.move(195, 421);
  await page.mouse.down();
  await expect(card).toHaveCount(0, { timeout: 3000 });
  await page.mouse.up();
  await page.setViewportSize({ width: 1440, height: 900 });

  const ads = page.locator("[data-spam]");
  await expect(ads).toHaveCount(INITIAL_COUNT);
  // The layer is min(100vw, 55.78dvh) wide and centred.
  const column = Math.min(1440, 0.5578 * 900);
  const left = (1440 - column) / 2;
  const boxes = await ads.evaluateAll((nodes) =>
    nodes.map((node) => node.getBoundingClientRect().toJSON()),
  );
  for (const box of boxes) {
    // Slack covers drift, rotation and the pop-in scale.
    expect(box.x).toBeGreaterThanOrEqual(left - 25);
    expect(box.x + box.width).toBeLessThanOrEqual(left + column + 25);
  }
});
