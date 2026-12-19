import { expect, test } from "@playwright/test";
import { INITIAL_COUNT } from "../src/SpamAds";

test("window controls, saved attempts, stacking and no recurring timer", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("./");
  await page.getByRole("button", { name: /Зажми/ }).focus();
  await page.keyboard.down("Space");
  const ads = page.locator("[data-spam]");
  const settings = page.getByLabel("Прогресс и настройки");
  await settings.waitFor();
  await page.keyboard.up("Space");
  await expect(ads).toHaveCount(0);
  await expect(page.getByLabel("Спи спокойно")).toBeDisabled();
  await settings.tap();
  await page.clock.runFor(5000);
  await expect(ads).toHaveCount(0);
  await page.goBack();
  await expect(ads).toHaveCount(INITIAL_COUNT, { timeout: 8000 });
  const texts = await ads.locator("p").allTextContents();
  expect(new Set(texts).size).toBe(INITIAL_COUNT);
  const state = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("daniil-hb.spam.v2") ?? "null"),
  );
  const hard = state.ads.filter((a: { stubborn: boolean }) => a.stubborn);
  expect(hard).toHaveLength(2);
  expect(
    state.ads.filter((a: { screamer: boolean }) => a.screamer),
  ).toHaveLength(1);
  expect(
    state.ads.some(
      (a: { screamer: boolean; rick: boolean }) => a.screamer && a.rick,
    ),
  ).toBe(false);
  const chosen = ads.filter({ has: page.locator(`[data-ad='${hard[0].id}']`) });
  const behind = await ads.nth(1).locator("[data-ad]").boundingBox();
  if (!behind) throw Error("Missing cross");
  await ads.first().dispatchEvent("pointerdown", {
    clientX: behind.x + 10,
    clientY: behind.y + 10,
  });
  await expect(ads).toHaveCount(8);
  await expect(ads.nth(1)).not.toHaveAttribute("data-defied", "1");
  const z = await ads.evaluateAll((nodes) =>
    nodes.map((node) => Number(getComputedStyle(node).zIndex)),
  );
  expect(z[0]).toBe(Math.max(...z));
  await chosen.locator("[data-ad]").dispatchEvent("click");
  await expect(chosen).toHaveAttribute("data-defied", "1");
  const bounds = await chosen
    .locator("button")
    .evaluateAll((buttons) =>
      buttons
        .filter((button) => button instanceof HTMLButtonElement)
        .map((button) => [
          button.offsetWidth,
          button.offsetHeight,
          button.offsetTop,
        ]),
    );
  expect(bounds).toHaveLength(3);
  for (const [w, h, y] of bounds)
    expect([w, h, y]).toEqual([44, 44, bounds[0][2]]);
  await chosen.getByLabel("Свернуть").dispatchEvent("click");
  await expect(chosen.locator("a")).toBeHidden();
  await page.reload();
  await expect(chosen).toHaveAttribute("data-mode", "min");
  await expect(chosen).toHaveAttribute("data-defied", "1");
  await chosen.getByLabel("Развернуть").dispatchEvent("click");
  await expect(chosen).toHaveAttribute("data-mode", "max");
  await page.reload();
  await expect(chosen).toHaveAttribute("data-mode", "max");
  await chosen.getByLabel("Восстановить").dispatchEvent("click");
  await expect(chosen).toHaveAttribute("data-mode", "normal");
  for (let i = 0; i < 11; i++)
    await ads.first().locator("[data-ad]").dispatchEvent("click");
  await expect(ads).toHaveCount(0);
  await page.clock.runFor(65000);
  await expect(ads).toHaveCount(0);
  await expect(page.getByLabel("Спи спокойно")).toBeEnabled();
});
test("slide-back returns to the same swarm minus the clicked window", async ({
  page,
}) => {
  await page.goto("./");
  const image = page.getByRole("img");
  await image.evaluate((img: HTMLImageElement) => img.decode());
  const card = page.getByRole("button", { name: /Зажми экран/ });
  await page.mouse.move(195, 421);
  await page.mouse.down();
  await expect(card).toHaveCount(0, { timeout: 3000 });
  await page.mouse.up();

  const ads = page.locator("[data-spam]");
  await expect(ads).toHaveCount(INITIAL_COUNT, { timeout: 8500 });
  const texts = await page.locator("[data-spam] p").allTextContents();
  const clicked = texts[texts.length - 1];

  await page.locator("[data-spam] a").last().dispatchEvent("click");
  await expect(page).toHaveURL(/spam\/[a-z]+\.html$/);
  await expect(page.getByLabel("Закрыть рекламу")).toBeVisible();

  await page.goBack();
  await expect(ads).toHaveCount(INITIAL_COUNT - 1);
  // allTextContents avoids the strict-mode trap of matching seven <p>s.
  const remainingTexts = await page.locator("[data-spam] p").allTextContents();
  expect(remainingTexts).not.toContain(clicked);
  expect(remainingTexts).toContain(texts[0]);
  await expect(page.locator("[data-enter=true]")).toHaveCount(0);
  await ads.last().locator("a").dispatchEvent("click");
  await page
    .getByRole("button", { name: "Закрыть рекламу", exact: true })
    .first()
    .waitFor();
  await expect(page).toHaveURL(/spam\/[a-z]+\.html$/);
  await page.getByRole("button", { name: "Закрыть рекламу" }).tap();
  await expect(ads).toHaveCount(INITIAL_COUNT - 2);
});

test("the trap window plays its own fullscreen show", async ({ page }) => {
  await page.goto("./");
  const image = page.getByRole("img");
  await image.evaluate((img: HTMLImageElement) => img.decode());
  const card = page.getByRole("button", { name: /Зажми экран/ });
  await page.mouse.move(195, 421);
  await page.mouse.down();
  await expect(card).toHaveCount(0, { timeout: 3000 });
  await page.mouse.up();

  const rick = page.locator("[data-spam] a[href*='dQw4w9WgXcQ']");
  await expect(rick).toHaveCount(1);
  await rick.dispatchEvent("click");

  const show = page.getByRole("dialog", { name: "Рикролл" });
  await expect(show).toBeVisible();
  await expect(show.getByText("NEVER GONNA GIVE YOU UP")).toBeVisible();

  await page.getByLabel("Прогресс и настройки").tap();
  await page.getByRole("button", { name: "Продолжить" }).tap();
  await expect(show).toBeVisible();
  await page.goBack();
  await expect(show).toHaveCount(0);
  await expect(page.getByLabel("Прогресс и настройки")).toBeVisible();
  await page.goForward();
  await expect(show).toBeVisible();
  // No close button: the show runs its full ten seconds.
  await expect(show.getByRole("button")).toHaveCount(0);
  await expect(show).toHaveCount(0, { timeout: 12000 });
  await expect(rick).toHaveCount(0);
  await expect(page.locator("[data-spam]")).toHaveCount(INITIAL_COUNT - 1);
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
  await expect(ads).toHaveCount(INITIAL_COUNT, { timeout: 8500 });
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
test("the slope ad survives a new tab and the gift ends the campaign", async ({
  page,
  context,
}) => {
  await page.goto("./");
  await page.getByRole("button", { name: /Зажми/ }).waitFor();
  await page.evaluate(() => {
    const key = "daniil-hb.progress.v1";
    const progress = JSON.parse(localStorage.getItem(key) ?? "{}");
    localStorage.setItem(
      key,
      JSON.stringify({
        ...progress,
        started: true,
        last: "home",
        visited: ["slope"],
      }),
    );
    localStorage.setItem(
      "daniil-hb.spam.v2",
      JSON.stringify({ run: progress.run, ads: [], seen: [] }),
    );
    history.replaceState({ run: progress.run, page: "home", depth: 0 }, "");
  });
  await page.reload();
  const slope = page.locator("[data-kind=slope]");
  await expect(slope.locator("a")).toHaveAttribute("href", /snow.html$/);
  await slope.getByLabel("Свернуть").dispatchEvent("click");
  await expect(slope).toHaveAttribute("data-mode", "min");
  const tab = await context.newPage();
  await tab.goto("./");
  await tab.getByRole("button", { name: /Зажми/ }).focus();
  await tab.keyboard.down("Space");
  await expect(tab.locator("[data-kind=slope]")).toHaveAttribute(
    "data-mode",
    "min",
  );
  await tab.keyboard.up("Space");
  await tab.close();
  await page.evaluate(() => {
    const key = "daniil-hb.progress.v1";
    const progress = JSON.parse(localStorage.getItem(key) ?? "{}");
    localStorage.setItem(
      key,
      JSON.stringify({
        ...progress,
        giftReceived: true,
        visited: ["slope", "sleep"],
      }),
    );
  });
  await page.reload();
  await expect(page.getByLabel("Спи спокойно")).toBeEnabled();
  await expect(page.locator("[data-spam]")).toHaveCount(0);
});
