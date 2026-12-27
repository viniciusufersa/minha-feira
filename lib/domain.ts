import { z } from "zod";
export const units = ["un", "kg", "g", "L"] as const;
const id = z.uuid();
const text = z.string().trim().max(160);
const name = text.min(1);
export const maxMoneyCents = 999_999_999;
const money = z.number().int().min(0).max(maxMoneyCents);
const qty = z.number().int().min(1).max(9999999);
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
    (i) => i.unit !== "un" || (i.qty % 1000 === 0 && i.minimum % 1000 === 0),
    "Informe unidades inteiras",
  )
  .refine(
    (i) => i.promo === null || i.promo <= i.price,
    "Promoção acima do preço normal",
  )
  .refine((i) => i.discount <= gross(i), "Desconto acima do subtotal");
export type ShoppingItem = z.infer<typeof item>;
export function gross(i: {
  qty: number;
  price: number;
  promo: number | null;
  minimum: number;
}) {
  const price = i.promo !== null && i.qty >= i.minimum ? i.promo : i.price;
  return Number((BigInt(price) * BigInt(i.qty) + 500n) / 1000n);
}
export function subtotal(i: ShoppingItem) {
  return gross(i) - i.discount;
}
export function total(items: ShoppingItem[]) {
  return items.reduce((s, i) => s + subtotal(i), 0);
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
function valid(s: ShoppingSession) {
  const links = s.items.flatMap((i) => (i.link ? [{ id: i.link }] : []));
  return (
    unique(s.items) &&
    unique(links) &&
    links.every((l) => s.list?.entries.some((e) => e.id === l.id && e.done)) &&
    (!s.list || unique(s.list.entries))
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
    (d) =>
      unique(d.lists) &&
      d.lists.every((l) => unique(l.entries)) &&
      unique([...d.history, ...(d.active ? [d.active] : [])]) &&
      (!d.active ||
        (d.active.paid === null &&
          d.active.finishedAt === null &&
          valid(d.active))) &&
      d.history.every(
        (s) => s.paid !== null && s.finishedAt !== null && valid(s),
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
  const d = v2.parse(value);
  return backup.parse({
    ...d,
    version: 3,
    active: d.active && migrate(d.active, false),
    history: d.history.map((s) => migrate(s, true)),
  });
}
export type Data = z.infer<typeof backup>;
export type UserPreferences = Data["preferences"];
export type Store = ShoppingSession["store"];
export type PriceHistory = {
  store: Store;
  date: string;
  product: Product;
  price: number;
};
export function prices(d: Data, p: Product): PriceHistory[] {
  if (!p.brand || !p.pack) return [];
  return d.history.flatMap((s) =>
    s.items
      .filter(
        (i) =>
          i.confirmed &&
          i.name === p.name &&
          i.brand === p.brand &&
          i.pack === p.pack &&
          i.unit === p.unit,
      )
      .map((i) => ({
        store: s.store,
        date: s.purchaseDate,
        product: p,
        price: i.price,
      })),
  );
}
export function decimal(v: string, places = 2) {
  const [whole, fraction = "", ...rest] = v.trim().replace(",", ".").split(".");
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
  return !budget
    ? ""
    : value > budget
      ? "Orçamento excedido"
      : value === budget
        ? "Limite atingido"
        : value * 5 >= budget * 4
          ? "80% ou mais do orçamento"
          : "";
}
export function change(s: ShoppingSession, oldId: string, next?: ShoppingItem) {
  const old = s.items.find((i) => i.id === oldId);
  const items = s.items.filter((i) => i.id !== oldId);
  if (next) items.splice(old ? s.items.indexOf(old) : 0, 0, next);
  const list = s.list && {
    ...s.list,
    entries: s.list.entries.map((e) =>
      e.id === next?.link
        ? { ...e, done: true }
        : e.id === old?.link
          ? { ...e, done: false }
          : e,
    ),
  };
  return { ...s, items, list };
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
