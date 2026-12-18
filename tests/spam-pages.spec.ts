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
