import { expect, test } from "@playwright/test";

test("landing page CTA dodges once, then pays out with a burst", async ({
  page,
}) => {
  await page.goto("spam/halyava.html");
  const cta = page.getByRole("button", { name: /ПОЛУЧИТЬ 100 ₽/ });

  // Dispatched clicks: the dodge transform and the fixed toast make tap's
  // hit-testing finicky, and the handler logic is what matters here.
  // First click dodges and roasts.
  await cta.dispatchEvent("click");
  await expect(page.locator(".spam-toast")).toContainText(
    "Халява не торопится",
  );
  await expect(cta).toHaveCSS("transform", /matrix/);

  // Second click pays out.
  await cta.dispatchEvent("click");
  await expect(page.locator(".spam-toast")).toContainText("ХАЛЯВА ЗАБРАНА");
  await expect(page.locator(".spam-spark").first()).toBeAttached();

  // Later clicks taunt.
  await cta.dispatchEvent("click");
  const taunt = await page.locator(".spam-toast").first().textContent();
  expect(taunt).toMatch(/наглость|крутить|спит/i);
});
test("toasts leave room for a second tap on the narrowest screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  for (const slug of ["girls", "banya", "halyava"]) {
    await page.goto(`spam/${slug}.html`);
    const cta = page.locator(".cta");
    await cta.tap();
    const tip = await page.locator(".spam-toast").boundingBox(),
      button = await cta.boundingBox();
    if (!tip || !button) throw Error("Missing message or button");
    expect(
      tip.y + tip.height <= button.y || button.y + button.height <= tip.y,
    ).toBe(true);
    await cta.tap();
    await expect(page.locator(".spam-toast")).toHaveText(
      (await cta.getAttribute("data-win")) ?? "",
    );
  }
});
