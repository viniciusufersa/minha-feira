import { expect, test, type Page } from "@playwright/test";

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" });
const shot = async (page: Page, name: string) => {
  await page.waitForTimeout(240);
  await page.screenshot({ path: "../work/estados/" + name + ".png" });
};
test("should_preserve_timestamps_when_correcting_migrated_purchase", async ({
  page,
}) => {
  await page.goto("/manifest.webmanifest");
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open("feira-local", 20);
        open.onupgradeneeded = () => open.result.createObjectStore("state");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result,
            tx = db.transaction("state", "readwrite");
          const base = {
            date: "2026-06-14T14:05:00.000Z",
            store: "Armazém",
            budget: null,
            items: [],
            list: null,
            payment: "",
            paid: null,
          };
          const entries = Array.from({ length: 45 }, (_, i) => ({
            id: crypto.randomUUID(),
            name:
              "Farinha integral de trigo especial para pão artesanal " +
              (i + 1),
            qty: 1000,
            note: "",
            category: "",
            estimate: null,
            done: false,
          }));
          tx.objectStore("state").put(
            {
              version: 2,
              active: {
                ...base,
                id: crypto.randomUUID(),
                store:
                  "Mercado com um nome muito extenso para testar quebra de linha",
                list: {
                  id: crypto.randomUUID(),
                  name: "Lista para a família toda",
                  entries,
                },
              },
              lists: [],
              history: [{ ...base, id: crypto.randomUUID(), paid: 1400 }],
              preferences: { defaultStore: "" },
            },
            "local",
          );
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
  );
  await page.goto("/");
  await button(page, "Continuar feira").click();
  await expect(page.getByText(/45 pendentes/)).toBeVisible();
  await shot(page, "lista-extensa");
  await page.locator(".shopping-list summary").click();
  const first = page.getByRole("checkbox", { name: /artesanal 1$/ });
  await first.click();
  await expect(first).toBeChecked();
  await page.reload();
  await button(page, "Continuar feira").click();
  await page.locator(".shopping-list summary").click();
  await expect(first).toBeChecked();
  await expect(page.getByText(/44 pendentes/)).toBeVisible();
  await button(page, "Histórico").click();
  await button(page, /Armazém/).click();
  await page.getByText("Data e horários").click();
  await button(page, /Data da compra/).click();
  await shot(page, "calendario");
  await button(page, "13/06/2026").click();
  await button(page, "Corrigir data").click();
  await expect(page.getByText("13/06/2026")).toBeVisible();
  const saved = await page.evaluate(
    () =>
      new Promise<{
        version: number;
        history: {
          purchaseDate: string;
          finishedAt: string;
          createdAt: null;
        }[];
        active: { startedAt: string };
      }>((resolve, reject) => {
        const open = indexedDB.open("feira-local");
        open.onsuccess = () => {
          const req = open.result
            .transaction("state")
            .objectStore("state")
            .get("local");
          req.onsuccess = () => {
            open.result.close();
            resolve(req.result);
          };
          req.onerror = () => reject(req.error);
        };
      }),
  );
  expect(saved.version).toBe(3);
  expect(saved.history[0]).toMatchObject({
    purchaseDate: "2026-06-13",
    finishedAt: "2026-06-14T14:05:00.000Z",
    createdAt: null,
  });
  expect(saved.active.startedAt).toBe("2026-06-14T14:05:00.000Z");
});
test("should_show_exact_subtotal_when_stepping_and_discounting", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 620 });
  await page.goto("/");
  await button(page, "Iniciar feira").click();
  await button(page, "Começar").click();
  await button(page, "À mão").click();
  await button(page, "Confirmar e adicionar").click();
  await expect(page.getByText("Preencha este campo.").first()).toBeVisible();
  await shot(page, "validacao");
  await page
    .getByRole("textbox", { name: "Produto", exact: true })
    .fill("Pão de leite");
  await page.locator("[name=price]").fill("4,40");
  await button(page, "Aumentar quantidade").click();
  await expect(page.locator(".subtotal")).toContainText("8,80");
  await page.getByText("Informações adicionais").click();
  await page.locator("[name=discount]").fill("9,00");
  await button(page, "Confirmar e adicionar").click();
  await expect(page.getByText("O desconto supera o subtotal.")).toBeVisible();
  await page.locator("[name=discount]").selectText();
  await page.locator("[name=discount]").pressSequentially("50");
  await page
    .getByRole("switch", { name: "Aplicar oferta se atingir o mínimo" })
    .check();
  const offer = page.locator("[name=promo]");
  await offer.pressSequentially("440");
  await expect(offer).toHaveValue("4,40");
  await page.locator("[name=minimum]").fill("2");
  await page
    .getByRole("checkbox", { name: "Verifiquei as demais condições da oferta" })
    .check();
  await expect(page.locator(".subtotal")).toContainText("8,30");
  await page.getByText("Padaria", { exact: true }).click();
  await shot(page, "categorias");
  await page.setViewportSize({ width: 320, height: 360 });
  await page.getByRole("textbox", { name: "Marca", exact: true }).focus();
  await expect(
    page.getByRole("textbox", { name: "Marca", exact: true }),
  ).toBeInViewport();
  await shot(page, "altura-reduzida");
  expect(
    await page
      .locator("dialog")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBe(true);
  await button(page, "Confirmar e adicionar").click();
  await expect(page.locator(".amount")).toContainText("8,30");
  await button(page, "Remover Pão de leite").click();
  await button(page, "Cancelar").click();
  await expect(page.locator(".amount")).toContainText("8,30");
});
test("should_recover_when_scan_ambiguous_and_offline", async ({
  page,
  context,
}) => {
  await page.route("**/api/scan", async (route) => {
    await new Promise((r) => setTimeout(r, 1000));
    await route.fulfill({
      json: {
        name: "Queijo",
        price: null,
        unit: null,
        brand: null,
        category: "Laticínios",
        pack: null,
        promo: null,
        pricing: null,
        condition: null,
        needsConfirmation: true,
        ambiguities: ["Duas etiquetas visíveis. Confira o preço."],
      },
    });
  });
  await page.goto("/");
  await button(page, /Escanear/).click();
  await page.locator("input[type=file]").setInputFiles("public/apple.png");
  await button(page, "Ler com Gemini").click();
  await expect(page.getByText("Lendo a etiqueta…")).toBeVisible();
  await shot(page, "processamento");
  await expect(page.getByText(/Duas etiquetas/)).toBeVisible();
  await shot(page, "ambiguidade");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await context.setOffline(true);
  await button(page, "Escanear").click();
  await page.locator("input[type=file]").setInputFiles("public/apple.png");
  await expect(button(page, "Ler com Gemini")).toBeDisabled();
  await expect(
    page.getByRole("alert").filter({ hasText: "Sem conexão" }),
  ).toBeVisible();
  await shot(page, "sem-conexao");
});
test("should_respect_insets_when_screen_has_safe_areas", async ({
  page,
  context,
}) => {
  const client = await context.newCDPSession(page);
  await client.send("Emulation.setSafeAreaInsetsOverride", {
    insets: { top: 36, bottom: 34 },
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(button(page, "Iniciar feira")).toBeVisible();
  const nav = page.getByRole("navigation");
  expect(
    await nav.evaluate((el) => parseFloat(getComputedStyle(el).paddingBottom)),
  ).toBeGreaterThanOrEqual(34);
  await shot(page, "area-segura");
  await button(page, "Configurações").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await shot(page, "preferencias-seguras");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.keyboard.press("Tab");
  await expect(page.locator(":focus-visible")).toHaveCount(1);
});
test("should_keep_actions_visible_and_sum_paid_when_shopping", async ({
  page,
}) => {
  const click = (name: string) => button(page, name).click();
  await page.goto("/");
  await click("Iniciar feira");
  await click("Começar");
  await click("À mão");
  await page
    .getByRole("textbox", { name: "Produto", exact: true })
    .fill(
      "Produto com uma descrição extensa para verificar a composição no celular",
    );
  await page.locator("[name=price]").fill("10,00");
  await page.getByText("Informações adicionais").click();
  await page.setViewportSize({ width: 320, height: 360 });
  await page.getByLabel("Marca", { exact: true }).focus();
  await expect(page.locator(".subtotal")).toBeInViewport({ ratio: 0.95 });
  await expect(button(page, "Confirmar e adicionar")).toBeInViewport({
    ratio: 0.95,
  });
  await click("Confirmar e adicionar");
  await page.setViewportSize({ width: 390, height: 650 });
  await expect(page.locator(".when")).toContainText("Início às");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(button(page, "Escanear")).toBeInViewport({ ratio: 0.95 });
  await click("Finalizar feira");
  await page.locator("[name=paid]").fill("9,50");
  await click("Pix");
  await click("Concluir compra");
  await expect(page.locator(".month")).toContainText("9,50");
  await expect(page.locator(".row").first()).toContainText("Pix");
});
