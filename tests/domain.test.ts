import sharp from "sharp";
import { afterEach, expect, it, vi } from "vitest";
import { POST } from "../app/api/scan/route";
import { POST as signIn, DELETE as signOut } from "../app/api/session/route";
import { allowed, ticket } from "../lib/access";
import {
  backup,
  change,
  decimal,
  importData,
  localDay,
  prices,
  recognition,
  subtotal,
  timestamps,
  total,
  warning,
  type ShoppingItem,
  type ShoppingSession,
} from "../lib/domain";
import { reserve } from "../lib/quota";

const id = () => crypto.randomUUID();
const item: ShoppingItem = {
  id: id(),
  name: "Arroz",
  category: "",
  brand: "Marca",
  pack: "1 kg",
  price: 1999,
  qty: 500,
  unit: "kg",
  discount: 0,
  condition: "",
  promo: null,
  minimum: 1000,
  confirmed: true,
  link: null,
};
const s: ShoppingSession = {
  id: id(),
  store: "",
  budget: null,
  list: null,
  ...timestamps(),
  paid: null,
  payment: "",
  items: [item],
};
const data = {
  version: 3 as const,
  preferences: { defaultStore: "" },
  active: null,
  history: [{ ...s, finishedAt: s.startedAt, paid: 999 }],
  lists: [],
};
it("should_round_up_when_half_cent", () => expect(subtotal(item)).toBe(1000));
it("should_parse_exactly_when_fractional", () => {
  expect(decimal("0,025", 3)).toBe(25);
  expect(decimal("0.29")).toBe(29);
  expect(() => decimal("2,999")).toThrow();
  expect(() => decimal("1e5")).toThrow();
  expect(subtotal({ ...item, unit: "L", qty: 125, price: 999 })).toBe(125);
  expect(subtotal({ ...item, unit: "g", qty: 125000, price: 3 })).toBe(375);
});
it("should_recalculate_when_offer_changes", () => {
  const sale = { ...item, promo: 1000, discount: 123 };
  expect(subtotal(sale)).toBe(877);
  const changed = change(s, item.id, { ...sale, qty: 2000 });
  expect(total(changed.items)).toBe(1877);
  expect(total(change(changed, item.id).items)).toBe(0);
});
it("should_notify_when_near_limit", () => {
  expect([79, 80, 100, 101].map((v) => warning(v, 100))).toEqual([
    "",
    "80% ou mais do orçamento",
    "Limite atingido",
    "Orçamento excedido",
  ]);
});
it("should_reject_when_backup_corrupted", () => {
  expect(backup.parse(data)).toEqual(data);
  for (const patch of [
    { qty: 0 },
    { discount: 1001 },
    { unit: "un" },
    { price: -1 },
    { price: 1.1 },
    { link: id() },
  ])
    expect(
      backup.safeParse({
        ...data,
        active: { ...s, items: [{ ...item, ...patch }] },
      }).success,
    ).toBe(false);
});
it("should_match_when_identity_verified", () => {
  expect(prices(data, item)).toHaveLength(1);
  expect(prices(data, { ...item, pack: "5 kg" })).toHaveLength(0);
  expect(prices(data, { ...item, unit: "g" })).toHaveLength(0);
  expect(
    prices(
      { ...data, history: [{ ...s, items: [{ ...item, confirmed: false }] }] },
      item,
    ),
  ).toHaveLength(0);
});
const reading = {
  name: null,
  price: null,
  unit: null,
  brand: null,
  category: null,
  pack: null,
  promo: null,
  pricing: null,
  condition: null,
  needsConfirmation: true,
  ambiguities: ["Ilegível"],
};
it("should_reject_when_response_malformed", () => {
  expect(recognition.parse(reading)).toEqual(reading);
  for (const p of [
    { price: -1 },
    { price: "1" },
    { unit: "caixa" },
    { extra: true },
  ])
    expect(recognition.safeParse({ ...reading, ...p }).success).toBe(false);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function send(body: unknown, valid = true, token = id()) {
  vi.stubEnv("SCAN_LOCAL_ONLY", "1");
  vi.stubEnv("GEMINI_API_KEY", id());
  vi.stubEnv("SCAN_TOKEN", token);
  vi.stubEnv("SCAN_PER_MINUTE", "20");
  return POST(
    new Request("https://localhost/api/scan", {
      method: "POST",
      body: JSON.stringify(body),
      headers: {
        "content-type": "application/json",
        "content-length": String(JSON.stringify(body).length),
        authorization: "Bearer " + (valid ? token : id()),
      },
    }),
  );
}
it("should_deny_when_token_invalid", async () =>
  expect((await send([], false)).status).toBe(401));
it("should_limit_when_quota_zero", async () => {
  vi.stubEnv("SCAN_PER_DAY", "0");
  expect((await send([])).status).toBe(429);
});
it("should_reject_when_fake_jpeg", async () => {
  for (const body of [
    [],
    ["/9j/AA=="],
    ["bm90YW5pbWFnZQ=="],
    ["X".repeat(1950001)],
  ])
    expect((await send(body)).status).toBe(400);
});
it("should_validate_when_receiving_two_photos", async () => {
  const jpg = (await sharp("public/apple.png").jpeg().toBuffer()).toString(
    "base64",
  );
  const mock = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({
        candidates: [
          {
            finishReason: "STOP",
            content: { parts: [{ text: JSON.stringify(reading) }] },
          },
        ],
      }),
    )
    .mockResolvedValueOnce(Response.json({}))
    .mockRejectedValueOnce(Error());
  vi.stubGlobal("fetch", mock);
  expect(await (await send([jpg, jpg])).json()).toEqual(reading);
  expect(JSON.parse(mock.mock.calls[0][1].body).contents[0].parts).toHaveLength(
    3,
  );
  expect((await send([jpg])).status).toBe(502);
  expect((await send([jpg])).status).toBe(502);
});
it("should_keep_wall_date_when_near_midnight", () => {
  expect(localDay(new Date(2026, 0, 1, 0, 5))).toBe("2026-01-01");
  expect(localDay(new Date(2026, 11, 31, 23, 59))).toBe("2026-12-31");
});
it("should_preserve_known_times_when_migrating_v2", () => {
  const date = "2025-06-08T02:03:00.000Z";
  const legacy = {
    id: id(),
    date,
    store: "Mercado",
    items: [item],
    payment: "",
    paid: null,
    list: null,
    budget: 9900,
  };
  const migrated = importData({
    ...data,
    version: 2,
    active: legacy,
    history: [{ ...legacy, id: id(), paid: 999 }],
  });
  expect(migrated.active).toMatchObject({
    createdAt: date,
    startedAt: date,
    finishedAt: null,
    budget: 9900,
  });
  expect(migrated.history[0]).toMatchObject({
    createdAt: null,
    startedAt: null,
    finishedAt: date,
    paid: 999,
    items: [item],
  });
  expect(importData(migrated)).toEqual(migrated);
  expect(() =>
    importData({
      ...migrated,
      active: { ...migrated.active, purchaseDate: "2026-02-30" },
    }),
  ).toThrow();
});

function answer(value: unknown, finishReason = "STOP") {
  return Response.json({
    candidates: [
      { finishReason, content: { parts: [{ text: JSON.stringify(value) }] } },
    ],
  });
}

async function sample() {
  return (await sharp("public/apple.png").jpeg().toBuffer()).toString("base64");
}
it("should_suppress_prices_when_label_is_ambiguous", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(
      answer({
        ...reading,
        price: 1290,
        promo: 990,
        needsConfirmation: false,
      }),
    ),
  );
  const response = await send([await sample()]);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.json()).toEqual(reading);
});
it("should_block_replay_when_same_photo_is_sent_twice", async () => {
  const mock = vi.fn().mockResolvedValue(answer(reading));
  vi.stubGlobal("fetch", mock);
  const token = id(),
    input = [await sample()];
  const results = await Promise.all([
    send(input, true, token),
    send(input, true, token),
  ]);
  expect(results.map((r) => r.status).sort()).toEqual([200, 429]);
  expect(mock).toHaveBeenCalledTimes(1);
});
it("should_block_when_shared_quota_is_unavailable", async () => {
  vi.stubEnv("VERCEL", "1");
  vi.stubEnv("SCAN_REDIS_URL", "");
  const mock = vi.fn();
  vi.stubGlobal("fetch", mock);
  expect((await send([await sample()])).status).toBe(503);
  expect(mock).not.toHaveBeenCalled();
});
it("should_keep_photo_private_when_shared_limit_is_reached", async () => {
  vi.stubEnv("VERCEL", "1");
  vi.stubEnv("SCAN_REDIS_URL", "https://quota.invalid");
  vi.stubEnv("SCAN_REDIS_TOKEN", id());
  const mock = vi.fn().mockResolvedValue(Response.json({ result: 0 }));
  vi.stubGlobal("fetch", mock);
  const jpeg = await sample();
  expect((await send([jpeg])).status).toBe(429);
  expect(mock).toHaveBeenCalledTimes(1);
  expect(mock.mock.calls[0][1].body).not.toContain(jpeg);
});
it("should_reject_when_incomplete_or_inconsistent", async () => {
  const mock = vi
    .fn()
    .mockResolvedValueOnce(answer(reading, "MAX_TOKENS"))
    .mockResolvedValueOnce(
      answer({ ...reading, unit: "kg", pricing: "volume" }),
    )
    .mockResolvedValueOnce(answer({ ...reading, price: 990, promo: 1290 }))
    .mockResolvedValueOnce(new Response(null, { status: 429 }));
  vi.stubGlobal("fetch", mock);
  const image = [await sample()];
  for (const code of [502, 502, 502, 429])
    expect((await send(image)).status).toBe(code);
});
it("should_clear_both_values_when_offer_has_no_evidence", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(
      answer({
        ...reading,
        price: 1290,
        promo: 1190,
        pack: "500 g",
        ambiguities: [],
      }),
    ),
  );
  const result = await (await send([await sample()])).json();
  expect(result).toMatchObject({
    price: null,
    promo: null,
    pack: null,
    needsConfirmation: true,
  });
  expect(result.ambiguities).toHaveLength(1);
});
it("should_preserve_condition_when_sale_is_explicit", async () => {
  const sale = {
    ...reading,
    price: 1290,
    promo: 990,
    condition: "3 ou mais",
    ambiguities: [],
  };
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(answer(sale)));
  expect(await (await send([await sample()])).json()).toEqual(sale);
});
it("should_stop_when_provider_times_out", async () => {
  vi.spyOn(AbortSignal, "timeout").mockReturnValueOnce(AbortSignal.abort());
  try {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(Error()));
    expect((await send([await sample()])).status).toBe(504);
  } finally {
    vi.restoreAllMocks();
  }
});

it("should_protect_session_when_behind_local_proxy", () => {
  const token = id();
  vi.stubEnv("SCAN_TOKEN", token);
  const url = "http://localhost:3425/api/session";
  const origin = "http://127.0.0.1:3425",
    host = "127.0.0.1:3425";
  const request = new Request(url, {
    headers: { host, origin, Authorization: "Bearer " + token },
  });
  const response = signIn(request);
  expect(response.status).toBe(204);
  const header = response.headers.get("set-cookie")!;
  expect(header).toContain("HttpOnly");
  expect(header).toContain("SameSite=Strict");
  expect(header).not.toContain(token);
  const cookie = header.split(";")[0];
  const scan = (value: string, source = origin) =>
    allowed(
      new Request(url, { headers: { host, origin: source, cookie: value } }),
      token,
    );
  expect(scan(cookie)).toBe(true);
  expect(scan(cookie + "x")).toBe(false);
  expect(scan("feira_scan=" + ticket(token, Date.now() - 1))).toBe(false);
  expect(scan(cookie, "https://example.org")).toBe(false);
  expect(signOut(request).headers.get("set-cookie")).toContain("Max-Age=0");
  expect(
    signIn(
      new Request("https://example.org/api/session", {
        headers: { Authorization: "Bearer " + token },
      }),
    ).headers.get("set-cookie"),
  ).toContain("Secure");
});
it("should_reject_when_concurrent_images_differ_or_month_is_disabled", async () => {
  vi.stubEnv("SCAN_PER_MINUTE", "100");
  const token = id();
  const done = await reserve(Buffer.from("first"), token, true);
  expect(done).toBeTypeOf("function");
  expect(await reserve(Buffer.from("other"), token, true)).toBeNull();
  await done!();
  vi.stubEnv("SCAN_PER_MONTH", "0");
  expect(await reserve(Buffer.from("other"), token, true)).toBeNull();
});
it("should_reject_when_quota_returns_invalid_data", async () => {
  vi.stubEnv("SCAN_REDIS_URL", "https://quota.invalid");
  vi.stubEnv("SCAN_REDIS_TOKEN", id());
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(Response.json({ result: "1" })),
  );
  await expect(reserve(Buffer.from("test"), id(), false)).rejects.toThrow();
});
it("should_reject_when_decimal_exceeds_safe_integer", () => {
  expect(() => decimal("9007199254740992")).toThrow();
});
it("should_preserve_cents_when_total_is_large", () => {
  const line = { ...item, qty: 9999999, price: 999999999 };
  expect(total(Array(500).fill(line))).toBe(4999999495000000);
});
it("should_reject_when_backup_duplicates_item_ids", () => {
  expect(() =>
    importData({
      ...data,
      history: [{ ...data.history[0], items: [item, item] }],
    }),
  ).toThrow();
});
