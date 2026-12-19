import { expect, test } from "@playwright/test";

test("the last ad replaces ordinary spam after four results, then allows a replay", async ({
  page,
}) => {
  await page.goto("./");
  await page.evaluate(() => {
    const visited = ["slot", "gym", "sleep", "slope"];
    localStorage.setItem(
      "daniil-hb.progress.v1",
      JSON.stringify({
        run: 84,
        started: true,
        last: "home",
        visited,
        completed: visited,
      }),
    );
    localStorage.setItem(
      "daniil-hb.spam.v2",
      JSON.stringify({ run: 84, ads: [], seen: visited.slice(0, 3) }),
    );
    history.replaceState({ run: 84, page: "home", depth: 0 }, "");
  });
  await page.reload();
  const ad = page.getByRole("dialog", { name: "Призовая реклама" });
  await expect(page.getByLabel("Прогресс и настройки")).toContainText("4/4");
  await expect(page.locator("[data-spam]")).toHaveCount(0);
  await expect(ad).toBeVisible();
  await ad.getByRole("button", { name: "Закрыть рекламу" }).tap();
  await expect(
    page.getByText("Даня, это уже реально", { exact: true }).last(),
  ).toBeVisible();
  await expect(
    page.getByText("Даня, это уже реально", { exact: true }).last(),
  ).toBeHidden();
  await page.goBack();
  const replay = page.getByRole("button", { name: /Повторить полёт/ });
  await expect(replay).toBeVisible();
  await page.reload();
  await replay.tap();
  await expect(ad).toBeVisible();
  await ad.getByRole("button", { name: /ЗАБРАТЬ ПРИЗ/ }).tap();
  await page.getByLabel("Показать управление полётом").tap();
  await page.getByRole("button", { name: "Назад" }).tap();
  await expect(replay).toBeVisible();
});

test("the flight lands on the voucher", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await page.evaluate(() => {
    const visited = ["slot", "gym", "sleep", "slope"];
    localStorage.setItem(
      "daniil-hb.progress.v1",
      JSON.stringify({
        run: 85,
        started: true,
        last: "home",
        visited,
        completed: visited,
      }),
    );
    history.replaceState({ run: 85, page: "home", depth: 0 }, "");
  });
  await page.reload();
  const texture = page.waitForResponse(/voucher\/voucher\.webp$/);
  await page.getByRole("button", { name: /ЗАБРАТЬ ПРИЗ/ }).tap();
  expect((await texture).ok()).toBe(true);
  await expect(page.getByRole("img", { name: /Pilotem na/ })).toBeVisible({
    timeout: 20_000,
  });
});
