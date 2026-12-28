import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

function ui(page: Page) {
  const btn = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const fill = (title: string, value: string) =>
    page.getByRole("textbox", { name: title, exact: true }).fill(value);
  return { btn, fill };
}
for (const width of [390, 820, 1366])
  test("should_fit_when_width_" + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.goto("/");
    await expect(page.getByText("Iniciar feira")).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(450);
    await page.screenshot({
      path: "../work/home" + width + ".png",
      fullPage: true,
    });
    for (const tab of ["Início", "Lista", "Histórico", "Feira"]) {
      await ui(page).btn(tab);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBeTruthy();
    }
  });
test("should_persist_purchase_when_offline", async ({ page, context }) => {
  const { btn, fill } = ui(page);
  await page.goto("/");
  await btn("Lista");
  await btn("Nova lista");
  await fill("Nome da lista", "Semanal");
  await btn("Adicionar item");
  await expect(page.getByRole("textbox", { name: "Nome do item" })).toHaveValue(
    "",
  );
  await fill("Nome do item", "Banana");
  await page.getByText("Detalhes do item").click();
  const estimate = page.locator("[name=estimate]");
  await estimate.pressSequentially("625");
  await expect(estimate).toHaveValue("6,25");
  await btn("Salvar item");
  await btn("Salvar lista");
  await btn("Duplicar Semanal");
  await expect(page.getByText("Semanal (cópia)")).toBeVisible();
  await btn("Início");
  await btn("Iniciar feira");
  await fill("Estabelecimento", "Mercado");
  await page.locator("[name=budget]").pressSequentially("1000");
  await expect(page.locator("[name=budget]")).toHaveValue("10,00");
  await page.getByLabel("Lista de compras").selectOption({ label: "Semanal" });
  await btn("Começar");
  await btn("À mão");
  await fill("Produto", "Banana");
  await page.locator("[name=price]").pressSequentially("1600");
  await page.getByLabel("Preço por").selectOption("kg");
  await fill("Quantidade (kg)", "0,500");
  await page.getByText("Informações adicionais").click();
  await page.getByLabel("Associar à lista").selectOption({ label: "Banana" });
  await btn("Confirmar e adicionar");
  await expect(page.getByText(/80%/)).toBeVisible();
  await expect(page.getByText(/0 pendentes/)).toBeVisible();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText("Continuar feira")).toBeVisible();
  expect(
    await page.evaluate(
      async () => !!(await caches.match("/basket.png", { ignoreSearch: true })),
    ),
  ).toBeTruthy();
  await btn("Continuar feira");
  await page.getByRole("button", { name: /^Banana/ }).click();
  await fill("Quantidade (kg)", "0,750");
  await btn("Salvar produto");
  await expect(page.getByText("Orçamento excedido")).toBeVisible();
  await page.screenshot({ path: "../work/cart.png" });
  await btn("Escanear");
  await page.locator("input[type=file]").setInputFiles("public/apple.png");
  await expect(
    page.getByRole("button", { name: "Ler com Gemini" }),
  ).toBeDisabled();
  await expect(
    page.getByRole("alert").filter({ hasText: "Sem conexão" }),
  ).toBeVisible();
  await btn("Adicionar à mão");
  await fill("Produto", "Arroz");
  await fill("Preço normal (R$)", "5,00");
  await btn("Confirmar e adicionar");
  await btn("Remover Arroz");
  await btn("Confirmar");
  await expect(page.getByText("Arroz")).toHaveCount(0);
  await btn("Finalizar feira");
  await page.locator("[name=paid]").pressSequentially("1199");
  await fill("Forma de pagamento", "Pix");
  await btn("Concluir compra");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByLabel("Mercado ou produto").fill("ZZZ");
  await expect(page.getByText("Nenhuma feira encontrada")).toBeVisible();
  await page.getByLabel("Mercado ou produto").fill("Banana");
  await page.getByRole("button", { name: /Mercado/ }).click();
  await expect(page.getByText(/Diferença/)).toContainText("0,01");
  await btn("Fechar");
  await btn("Configurações");
  const file = page.waitForEvent("download");
  await btn("Exportar backup");
  const path = await (await file).path();
  const payload = await readFile(path);
  expect(JSON.parse(payload.toString()).history[0].paid).toBe(1199);
  expect(JSON.parse(payload.toString()).lists[0].entries[0].estimate).toBe(625);
  const input = page.locator("input[type=file]");
  await input.setInputFiles({
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  await expect(page.getByText(/Backup inválido/)).toBeVisible();
  const restored = JSON.parse(payload.toString());
  restored.history[0].store = "Mercado restaurado";
  await input.setInputFiles({
    name: "ok.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(restored)),
  });
  await btn("Substituir dados");
  await btn("Confirmar");
  await page.getByRole("button", { name: /Mercado restaurado/ }).click();
  await btn("Repetir feira");
  await expect(page.getByText("Finalizar feira")).toBeVisible();
});
test("should_require_review_when_scan_is_uncertain", async ({ page }) => {
  const { btn } = ui(page);
  await page.route("**/api/scan", (route) =>
    route.fulfill({
      json: {
        name: "Maçã",
        price: 123,
        unit: "un",
        brand: null,
        category: null,
        pack: null,
        promo: null,
        pricing: "unidade",
        condition: null,
        needsConfirmation: true,
        ambiguities: ["Duas etiquetas"],
      },
    }),
  );
  await page.goto("/");
  await page.getByRole("button", { name: /Escanear/ }).click();
  for (let i = 0; i < 2; i++)
    await page.locator("input[type=file]").setInputFiles("public/apple.png");
  await btn("Ler com Gemini");
  await expect(page.getByText(/Duas etiquetas/)).toBeVisible();
  const price = page.locator("[name=price]");
  await expect(price).toHaveValue("1,23");
  await price.selectText();
  await price.pressSequentially("1290");
  await btn("Confirmar e adicionar");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("checkbox", { name: /Conferi/ }).check();
  await btn("Confirmar e adicionar");
  await expect(page.getByText("Maçã")).toBeVisible();
  await expect(page.locator(".amount")).toContainText("12,90");
});

test("should_edit_and_delete_when_managing_lists", async ({ page }) => {
  const { btn, fill } = ui(page);
  await page.goto("/");
  await btn("Lista");
  await btn("Nova lista");
  await fill("Nome da lista", "Diária");
  await btn("Salvar lista");
  await page.getByRole("button", { name: /^Diária/ }).click();
  await fill("Nome da lista", "Padaria");
  await btn("Salvar lista");
  await expect(page.getByText("Padaria")).toBeVisible();
  await btn("Excluir Padaria");
  await btn("Confirmar");
  await expect(page.getByText(/O que está faltando/)).toBeVisible();
});
test("should_report_unconfigured_when_no_key", async ({ request }) => {
  const response = await request.post("/api/scan", { data: [] });
  expect(response.status()).toBe(503);
});

test.use({
  launchOptions: {
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
    ],
  },
});
test("should_retry_when_network_fails", async ({ page }) => {
  const { btn } = ui(page);
  await page.route("**/api/scan", (route) => route.abort());
  await page.goto("/");
  await page.getByRole("button", { name: /Escanear/ }).click();
  await page.waitForFunction(
    () => !!document.querySelector("video")?.videoWidth,
  );
  await expect(page.getByRole("dialog")).toHaveCSS("opacity", "1");
  await page.screenshot({ path: "../work/estados/camera-virtual.png" });
  await btn("Fotografar");
  await btn("Ler com Gemini");
  await expect(page.getByText(/Falha de conexão/)).toBeVisible();
  await page.unroute("**/api/scan");
  await btn("Ler com Gemini");
  await expect(page.getByText(/Scanner não configurado/)).toBeVisible();
});
