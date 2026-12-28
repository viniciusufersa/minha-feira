import { z } from "zod";

export const units = ["un", "kg", "g", "L"] as const;
const id = z.uuid();
const text = z.string().trim().max(160);
const name = text.min(1);

export const maxQuantity = 9_999_999;

export const maxMoneyCents = 999_999_999;
const money = z.number().int().min(0).max(maxMoneyCents);
const qty = z.number().int().min(1).max(maxQuantity);
const product = z.strictObject({
  name,
  brand: text,
  pack: text,
  unit: z.enum(units),
});

export type Product = z.infer<typeof product>;
const entry = z.strictObject({
  id,
  name,
  qty,
  category: text,
  note: text,
  estimate: money.nullable(),
  done: z.boolean(),
});
const list = z.strictObject({ id, name, entries: z.array(entry).max(1000) });

export type ShoppingList = z.infer<typeof list>;

export type ShoppingListItem = z.infer<typeof entry>;
const item = product
  .extend({
    id,
    category: text,
    qty,
    price: money,
    discount: money,
    promo: money.nullable(),
    minimum: qty,
    condition: text,
    confirmed: z.boolean(),
    link: id.nullable(),
  })
  .refine(
    (item) =>
      item.unit !== "un" ||
      (item.qty % 1000 === 0 && item.minimum % 1000 === 0),
    "Informe unidades inteiras",
  )
  .refine(
    (item) => item.promo === null || item.promo <= item.price,
    "Promoção acima do preço normal",
  )
  .refine((item) => item.discount <= gross(item), "Desconto acima do subtotal");

export type ShoppingItem = z.infer<typeof item>;

export function gross(item: {
  qty: number;
  price: number;
  promo: number | null;
  minimum: number;
}) {
  const price =
    item.promo !== null && item.qty >= item.minimum ? item.promo : item.price;
  return Number((BigInt(price) * BigInt(item.qty) + 500n) / 1000n);
}

export function subtotal(item: ShoppingItem) {
  return gross(item) - item.discount;
}

export function total(items: ShoppingItem[]) {
  return items.reduce((sum, item) => sum + subtotal(item), 0);
}

const legacy = z.strictObject({
  id,
  store: text,
  budget: money.positive().nullable(),
  items: z.array(item).max(500),
  list: list.nullable(),
  date: z.iso.datetime(),
  paid: money.nullable(),
  payment: text,
});

export function localDay(now = new Date()) {
  return [
    String(now.getFullYear()).padStart(4, "0"),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}

export const dayLabel = (day: string) => day.split("-").reverse().join("/");

export function timestamps(now = new Date()) {
  const time = now.toISOString();
  return {
    purchaseDate: localDay(now),
    createdAt: time,
    startedAt: time,
    finishedAt: null,
  };
}

const session = legacy.omit({ date: true }).extend({
  purchaseDate: z.iso.date(),
  createdAt: z.iso.datetime().nullable(),
  startedAt: z.iso.datetime().nullable(),
  finishedAt: z.iso.datetime().nullable(),
});

export type ShoppingSession = z.infer<typeof session>;
const unique = (rows: { id: string }[]) =>
  new Set(rows.map((r) => r.id)).size === rows.length;

function hasValidLinks(session: ShoppingSession) {
  const links = session.items.flatMap((item) =>
    item.link ? [{ id: item.link }] : [],
  );
  return (
    unique(session.items) &&
    unique(links) &&
    links.every((l) =>
      session.list?.entries.some((e) => e.id === l.id && e.done),
    ) &&
    (!session.list || unique(session.list.entries))
  );
}

export const backup = z
  .strictObject({
    version: z.literal(3),
    active: session.nullable(),
    lists: z.array(list),
    history: z.array(session),
    preferences: z.strictObject({ defaultStore: text }),
  })
  .refine(
    (data) =>
      unique(data.lists) &&
      data.lists.every((l) => unique(l.entries)) &&
      unique([...data.history, ...(data.active ? [data.active] : [])]) &&
      (!data.active ||
        (data.active.paid === null &&
          data.active.finishedAt === null &&
          hasValidLinks(data.active))) &&
      data.history.every(
        (session) =>
          session.paid !== null &&
          session.finishedAt !== null &&
          hasValidLinks(session),
      ),
    "Dados inconsistentes",
  );
const v2 = z.strictObject({
  version: z.literal(2),
  active: legacy.nullable(),
  history: z.array(legacy),
  lists: z.array(list),
  preferences: z.strictObject({ defaultStore: text }),
});

export function importData(value: unknown) {
  if (
    typeof value !== "object" ||
    value === null ||
    !("version" in value) ||
    value.version !== 2
  )
    return backup.parse(value);
  function migrate({ date, ...rest }: z.infer<typeof legacy>, closed: boolean) {
    return {
      ...rest,
      purchaseDate: localDay(new Date(date)),
      createdAt: closed ? null : date,
      startedAt: closed ? null : date,
      finishedAt: closed ? date : null,
    };
  }

  const data = v2.parse(value);
  return backup.parse({
    ...data,
    version: 3,
    active: data.active && migrate(data.active, false),
    history: data.history.map((session) => migrate(session, true)),
  });
}

export type Data = z.infer<typeof backup>;

export function createSession(data: Data): ShoppingSession {
  return {
    id: crypto.randomUUID(),
    store: data.preferences.defaultStore,
    budget: null,
    list: null,
    ...timestamps(),
    paid: null,
    payment: "",
    items: [],
  };
}

export type Store = ShoppingSession["store"];

export type PriceHistory = {
  store: Store;
  date: string;
  product: Product;
  price: number;
};

export function prices(data: Data, product: Product): PriceHistory[] {
  if (!product.brand || !product.pack) return [];
  return data.history.flatMap((session) =>
    session.items
      .filter(
        (item) =>
          item.confirmed &&
          item.name === product.name &&
          item.brand === product.brand &&
          item.pack === product.pack &&
          item.unit === product.unit,
      )
      .map((item) => ({
        store: session.store,
        date: session.purchaseDate,
        product,
        price: item.price,
      })),
  );
}

export function decimal(value: string, places = 2) {
  const [whole, fraction = "", ...rest] = value
    .trim()
    .replace(",", ".")
    .split(".");
  if (
    rest.length ||
    !/^\d+$/.test(whole) ||
    !/^\d*$/.test(fraction) ||
    fraction.length > places
  )
    throw Error("Número inválido. Use até " + places + " casas decimais.");
  const result = Number(whole + fraction.padEnd(places, "0"));
  if (!Number.isSafeInteger(result)) throw Error("Número fora do limite.");
  return result;
}

export const fmt = (n: number | null | undefined, places = 2) =>
  n == null
    ? ""
    : (n / 10 ** places).toFixed(places).replace(".", ",").replace(/,000$/, "");

export const brl = (n: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    n / 100,
  );

export function warning(value: number, budget: number | null) {
  if (!budget) return "";
  if (value > budget) return "Orçamento excedido";
  if (value === budget) return "Limite atingido";
  return value * 5 >= budget * 4 ? "80% ou mais do orçamento" : "";
}

export function change(
  session: ShoppingSession,
  oldId: string,
  next?: ShoppingItem,
) {
  const previous = session.items.find((item) => item.id === oldId);
  const items = session.items.filter((item) => item.id !== oldId);
  if (next)
    items.splice(previous ? session.items.indexOf(previous) : 0, 0, next);
  const list = session.list && {
    ...session.list,
    entries: session.list.entries.map((e) =>
      e.id === next?.link
        ? { ...e, done: true }
        : e.id === previous?.link
          ? { ...e, done: false }
          : e,
    ),
  };
  return { ...session, items, list };
}

export const recognition = z
  .strictObject({
    name: name.nullable(),
    brand: name.nullable(),
    category: name.nullable(),
    price: money.nullable(),
    pricing: z.enum(["unidade", "peso", "volume"]).nullable(),
    unit: z.enum(units).nullable(),
    pack: name.nullable(),
    promo: money.nullable(),
    condition: name.nullable(),
    ambiguities: z.array(name).max(10),
    needsConfirmation: z.boolean(),
  })
  .refine(
    (r) =>
      !r.unit ||
      !r.pricing ||
      r.pricing ===
        (r.unit === "un" ? "unidade" : r.unit === "L" ? "volume" : "peso"),
  )
  .refine((r) => r.promo === null || r.price === null || r.promo <= r.price);
