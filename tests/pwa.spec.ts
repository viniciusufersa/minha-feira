import { test, expect } from "@playwright/test";
test("should_activate_update_and_reopen_offline_when_worker_is_waiting", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await expect(page.getByText("Iniciar feira")).toBeVisible();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  const cached = await page.evaluate(async () =>
    Promise.all(
      [
        "/",
        "/manifest.webmanifest",
        "/basket.png",
        "/icon192.png",
        "/icon512.png",
      ].map(async (url) => !!(await caches.match(url, { ignoreSearch: true }))),
    ),
  );
  expect(cached.every(Boolean)).toBe(true);
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Iniciar feira");
  await click("Começar");
  await click("À mão");
  await page.getByLabel("Produto", { exact: true }).fill("Café");
  await page.locator("[name=price]").pressSequentially("1290");
  await click("Confirmar e adicionar");
  await expect(page.locator(".amount")).toContainText("12,90");
  await page.evaluate(async () => {
    await navigator.serviceWorker.register("/sw.js?test-update=1", {
      scope: "/",
    });
  });
  await page.getByRole("button", { name: "Atualizar aplicativo" }).click();
  await page.waitForFunction(() =>
    navigator.serviceWorker.controller?.scriptURL.includes("test-update"),
  );
  await expect(page.getByText("Continuar feira")).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await click("Continuar feira");
  await expect(page.locator(".amount")).toContainText("12,90");
  await expect(page.getByText(/Sem conexão/)).toBeVisible();
});
