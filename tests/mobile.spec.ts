import type { Locator } from "@playwright/test";
import { chromium, devices, expect, test, webkit } from "@playwright/test";

async function verifyStepper(step: Locator) {
  const aligned = await step.evaluate((element) => {
    const center = (node: Element) => {
      const { x, y, width, height } = node.getBoundingClientRect();
      return { x: x + width / 2, y: y + height / 2, width, height };
    };
    const input = center(element.querySelector("input")!);
    return [...element.querySelectorAll("button")].every((button) => {
      const target = center(button);
      const icon = button.querySelector("svg")!;
      const symbol = center(icon);
      return (
        target.width === 44 &&
        target.height === 44 &&
        symbol.width === 18 &&
        symbol.height === 18 &&
        getComputedStyle(icon).strokeWidth === "1.7px" &&
        Math.abs(target.y - input.y) < 1 &&
        Math.abs(symbol.x - target.x) < 1 &&
        Math.abs(symbol.y - target.y) < 1
      );
    });
  });
  expect(aligned).toBe(true);
}

async function paste(field: Locator, text: string) {
  await field.evaluate((node, value) => {
    const data = new DataTransfer();
    data.setData("text/plain", value);
    node.dispatchEvent(
      new ClipboardEvent("paste", {
        clipboardData: data,
        bubbles: true,
        cancelable: true,
      }),
    );
  }, text);
}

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
        let page = await context.newPage();
        const btn = (name: string) =>
          page.getByRole("button", { name, exact: true }).click();
        await page.goto("/");
        await btn("Iniciar feira");
        await btn("Começar");
        await btn("À mão");
        await page
          .getByRole("textbox", { name: "Produto", exact: true })
          .fill("Aveia");
        await verifyStepper(page.locator(".step"));
        const price = page.locator("[name=price]");
        await expect(price).toHaveAttribute("inputmode", "numeric");
        for (const [digit, masked] of [
          ["1", "0,01"],
          ["2", "0,12"],
          ["9", "1,29"],
          ["0", "12,90"],
          ["0", "129,00"],
        ]) {
          await price.press(digit);
          await expect(price).toHaveValue(masked);
        }
        await price.press("Backspace");
        await expect(price).toHaveValue("12,90");
        await price.evaluate((node: HTMLInputElement) =>
          node.setSelectionRange(3, 3),
        );
        await price.press("Backspace");
        await expect(price).toHaveValue("1,90");
        await expect(price).toHaveJSProperty("selectionStart", 1);
        await price.press("2");
        await expect(price).toHaveValue("12,90");
        await price.selectText();
        await paste(price, "R$ 9.999.999,99");
        await expect(price).toHaveValue("9999999,99");
        await price.press("9");
        await expect(price).toHaveValue("9999999,99");
        await price.selectText();
        await paste(price, "R$ 12,90");
        await expect(price).toHaveValue("12,90");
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
        await expect(price).toHaveValue("12,90");
        await price.selectText();
        await price.pressSequentially("1000");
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
        await page.close();
        page = await context.newPage();
        await page.goto("/");
        await btn("Continuar feira");
        await expect(page.locator("button.product")).toHaveCount(0);
        await btn("Lista");
        await btn("Nova lista");
        await page.getByLabel("Nome da lista").fill("Teste");
        await btn("Adicionar item");
        await verifyStepper(page.locator(".step"));
      } finally {
        await browser.close();
      }
    },
  );
}
