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

test("Safari bars take the edge colours of the open screen", async ({
  page,
}) => {
  await page.goto("./");
  const theme = page.locator('meta[name="theme-color"]');
  await expect(theme).toHaveAttribute("content", "#fb5ea2");
  await page.getByRole("button", { name: /Зажми экран/ }).hover();
  await page.mouse.down();
  await expect(theme).toHaveAttribute("content", "#0d090b", { timeout: 5000 });
  await page.mouse.up();
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(8, 6, 10)",
  );
});
