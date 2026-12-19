import { expect, test } from "@playwright/test";

test("a laptop window shows the page at iPhone size", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("./");
  const phone = page.frameLocator("iframe");
  await expect(
    phone.getByRole("button", { name: /Зажми экран/ }),
  ).toBeVisible();
  const size = await phone
    .locator("html")
    .evaluate(() => [window.innerWidth, window.innerHeight]);
  expect(size).toEqual([390, 844]);
  await expect(phone.locator("iframe")).toHaveCount(0);
});

test("the phone itself gets no frame", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByRole("button", { name: /Зажми экран/ })).toBeVisible();
  await expect(page.locator("iframe")).toHaveCount(0);
});
