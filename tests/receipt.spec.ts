import { expect, test, type Page } from "@playwright/test";
import type { ShoppingSession } from "../lib/domain";

test.use({ timezoneId: "America/Sao_Paulo" });

const receipt: ShoppingSession = {
  id: "92a7d637-dbc8-4f97-bb8a-7cc8581681be",
  store: "Mercado editorial com nome longo",
  purchaseDate: "2026-06-14",
  createdAt: "2026-06-14T14:00:00.000Z",
  startedAt: "2026-06-14T14:05:00.000Z",
  finishedAt: "2026-06-14T15:35:00.000Z",
  budget: null,
  payment: "Pix",
  paid: 999999999,
  list: null,
  items: [
    {
      id: "3c55c5a3-85c1-4e3c-a970-cd89e15d11d8",
      name: "Farinha integral de trigo especial para pão artesanal com embalagem econômica e descrição longa",
      brand: "Marca da casa",
      pack: "1 kg",
      category: "",
      unit: "un",
      qty: 1000,
      price: 999999999,
      discount: 0,
      promo: null,
      minimum: 1000,
      condition: "",
      confirmed: true,
      link: null,
    },
  ],
};

async function openReceipt(page: Page, session = receipt) {
  await page.goto("/manifest.webmanifest");
  await page.evaluate(
    (purchase) =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open("feira-local", 20);
        request.onupgradeneeded = () =>
          request.result.createObjectStore("state");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const transaction = db.transaction("state", "readwrite");
          transaction.objectStore("state").put(
            {
              version: 3,
              active: null,
              history: [purchase],
              lists: [],
              preferences: { defaultStore: "" },
            },
            "local",
          );
          transaction.oncomplete = () => {
            db.close();
            resolve();
          };
          transaction.onerror = () => reject(transaction.error);
        };
      }),
    session,
  );
  await page.goto("/");
  await page.getByRole("button", { name: "Histórico" }).click();
  await page.getByRole("button", { name: /Mercado editorial/ }).click();
  await page.getByText("Data e horários").click();
}

test("should_keep_receipt_values_on_one_line_when_mobile_width_changes", async ({
  page,
}) => {
  await openReceipt(page);
  const timeline = page.locator(".receipt-timeline");
  await expect(timeline.locator("li")).toHaveCount(3);
  await expect(timeline).toContainText("Criação da feira");
  await expect(timeline).toContainText("Início da compra");
  await expect(timeline).toContainText("Compra concluída");
  await expect(timeline.locator("time")).toHaveText([
    "11:00",
    "11:05",
    "12:35",
  ]);
  await expect(timeline.locator("small")).toHaveCount(0);
  await expect(page.locator(".receipt-duration")).toHaveText(
    "Duração da compra · 1 h 30 min",
  );

  for (const width of [320, 390, 430]) {
    await page.setViewportSize({ width, height: 800 });
    const layout = await page.locator("dialog").evaluate((dialog) => {
      const ticket = dialog.querySelector<HTMLElement>(".ticket")!;
      const values = [
        ...dialog.querySelectorAll<HTMLElement>(".receipt-value"),
      ];
      return {
        dialogFits: dialog.scrollWidth <= dialog.clientWidth,
        ticketFits: ticket.scrollWidth <= ticket.clientWidth,
        values: values.map((value) => ({
          text: value.textContent,
          whiteSpace: getComputedStyle(value).whiteSpace,
        })),
      };
    });
    expect(layout.dialogFits).toBe(true);
    expect(layout.ticketFits).toBe(true);
    expect(layout.values).toHaveLength(4);
    expect(layout.values.every((value) => value.whiteSpace === "nowrap")).toBe(
      true,
    );
    expect(layout.values[0].text).toBe("R$ 9.999.999,99");
  }

  await page.getByRole("button", { name: /Data da compra/ }).click();
  await page.getByRole("button", { name: "13/06/2026" }).click();
  await expect(timeline.locator("small")).toHaveText([
    "14/06/2026",
    "14/06/2026",
    "14/06/2026",
  ]);
});

test("should_show_missing_receipt_events_without_inventing_duration", async ({
  page,
}) => {
  await openReceipt(page, { ...receipt, createdAt: null, startedAt: null });
  await expect(page.locator(".receipt-event-missing")).toHaveText([
    "Sem registro",
    "Sem registro",
  ]);
  await expect(page.locator(".receipt-duration")).toHaveCount(0);
});
