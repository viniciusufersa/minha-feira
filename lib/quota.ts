import { createHmac, randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";

const leaseMs = 40000,
  duplicateMs = 30000;

export function limits() {
  return [
    Number(process.env.SCAN_PER_MINUTE ?? 5),
    Number(process.env.SCAN_PER_DAY ?? 40),
    Number(process.env.SCAN_PER_MONTH ?? 400),
  ];
}

export const acquireScript = `
for i=1,3 do
 if tonumber(redis.call("GET",KEYS[i]) or "0") >= tonumber(ARGV[i]) then return 0 end
end
if redis.call("EXISTS",KEYS[4],KEYS[5])>0 then return 0 end
for i=1,3 do
 if redis.call("INCR",KEYS[i])==1 then redis.call("PEXPIRE",KEYS[i],ARGV[i+3]) end
end
redis.call("SET",KEYS[4],"1","PX",ARGV[7])
redis.call("SET",KEYS[5],ARGV[8],"PX",ARGV[9])
return 1`;

export const releaseScript = `
if redis.call("GET",KEYS[1])==ARGV[1] then return redis.call("DEL",KEYS[1]) end
return 0`;

async function redis(
  script: string,
  keys: string[],
  args: (number | string)[],
) {
  const url =
      process.env.SCAN_REDIS_URL ||
      process.env.KV_REST_API_URL ||
      process.env.UPSTASH_REDIS_REST_URL,
    secret =
      process.env.SCAN_REDIS_TOKEN ||
      process.env.KV_REST_API_TOKEN ||
      process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !secret || new URL(url).protocol !== "https:")
    throw Error("quota");
  const res = await fetch(url, {
    method: "POST",
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(2500),
    headers: {
      Authorization: "Bearer " + secret,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(["EVAL", script, keys.length, ...keys, ...args]),
  });
  if (!res.ok) throw Error("quota");
  const data = await res.json();
  if (data.result !== 1 && data.result !== 0) throw Error("quota");
  return data.result === 1;
}

const testStore = ".test-" + randomUUID() + ".sqlite";

function localStore<T>(action: (db: DatabaseSync) => T) {
  const db = new DatabaseSync(
    process.env.NODE_ENV === "test" ? testStore : ".scan.sqlite",
  );
  try {
    db.exec(
      "PRAGMA busy_timeout=1500; CREATE TABLE IF NOT EXISTS quota (id TEXT PRIMARY KEY, used INTEGER, expires INTEGER, owner TEXT); BEGIN IMMEDIATE",
    );
    const result = action(db);
    db.exec("COMMIT");
    return result;
  } finally {
    db.close();
  }
}

export async function reserve(payload: Buffer, token: string, local: boolean) {
  const caps = limits();
  if (caps.some((n) => !Number.isSafeInteger(n) || n <= 0)) return null;
  const key = createHmac("sha256", token).update(payload).digest("hex");
  const now = Date.now(),
    date = new Date(now).toISOString();
  const keys = ["minute", date.slice(0, 10), date.slice(0, 7), key, "busy"].map(
    (id) => "{feira}:" + id,
  );
  const ttl = [60000, 86400000, 31 * 86400000, duplicateMs, leaseMs];
  const owner = randomUUID();
  const ok = local
    ? localStore((db) => {
        db.prepare("DELETE FROM quota WHERE expires<=?").run(now);
        const read = db.prepare("SELECT used FROM quota WHERE id=?");
        if (
          keys.some(
            (id, i) => Number(read.get(id)?.used ?? 0) >= (caps[i] ?? 1),
          )
        )
          return false;
        const upsert = db.prepare(
          "INSERT INTO quota VALUES (?,1,?,?) ON CONFLICT(id) DO UPDATE SET used=used+1",
        );
        keys.forEach((id, i) => upsert.run(id, now + ttl[i], owner));
        return true;
      })
    : await redis(acquireScript, keys, [
        ...caps,
        ...ttl.slice(0, 4),
        owner,
        leaseMs,
      ]);
  if (!ok) return null;
  return async () => {
    try {
      if (local)
        localStore((db) =>
          db
            .prepare("DELETE FROM quota WHERE id=? AND owner=?")
            .run(keys[4], owner),
        );
      else await redis(releaseScript, [keys[4]], [owner]);
    } catch {
      console.warn("Liberação de leitura pendente até expirar o bloqueio.");
    }
  };
}
