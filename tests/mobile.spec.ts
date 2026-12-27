import { test, expect, devices, webkit, chromium } from "@playwright/test";
for (const iphone of [true, false]) {
  test(
    "should_recover_cart_when_offline_" + (iphone ? "webkit" : "android"),
    async ({ baseURL }) => {
      const browser = await (iphone ? webkit : chromium).launch(
        iphone ? { channel: "" } : { channel: "chrome" },
      );
      try {
        const context = await browser.newContext({
          ...devices[iphone ? "iPhone 13" : "Pixel 7"],
          baseURL,
        });
        const page = await context.newPage();
        const btn = (name: string) =>
          page.getByRole("button", { name, exact: true }).click();
        await page.goto("/");
        await btn("Iniciar feira");
        await btn("Começar");
        await btn("À mão");
        await page
          .getByRole("textbox", { name: "Produto", exact: true })
          .fill("Aveia");
        await page.locator("[name=price]").fill("12,90");
        await btn("Confirmar e adicionar");
        await expect(page.locator(".amount")).toContainText("12,90");
        await page.evaluate(async () => {
          await navigator.serviceWorker.ready;
        });
        await page.waitForFunction(() => !!navigator.serviceWorker.controller);
        await context.setOffline(true);
        await page.reload();
        await btn("Continuar feira");
        await page.locator("button.product").click();
        await page.locator("[name=price]").fill("10,00");
        await page.getByLabel("Preço por").selectOption("kg");
        await page.locator("[name=qty]").fill("0,555");
        await btn("Salvar produto");
        await expect(page.locator(".amount")).toContainText("5,55");
        await expect(page.getByRole("dialog")).toHaveCount(0);
        await expect(
          page.locator(".section").filter({ hasText: "Carrinho" }),
        ).not.toContainText("0 un.");
        const toast = await page.locator(".toast").boundingBox();
        const actions = await page.locator(".cart-actions").boundingBox();
        expect(toast!.y + toast!.height).toBeLessThanOrEqual(actions!.y);
        await page.screenshot({
          path: "../work/cart-" + (iphone ? "webkit" : "android") + ".png",
        });
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
        await btn("Remover Aveia");
        await btn("Confirmar");
        await expect(page.locator(".amount")).toContainText("0,00");
        await context.setOffline(false);
        await page.waitForFunction(() => navigator.onLine);
        await page.reload();
        await btn("Continuar feira");
        await expect(page.locator("button.product")).toHaveCount(0);
      } finally {
        await browser.close();
      }
    },
  );
}
