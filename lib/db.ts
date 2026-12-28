import Dexie, { type Table } from "dexie";
import { type Data, backup, importData } from "./domain";

const db = new Dexie("feira-local");
db.version(1).stores({ state: "" });
db.version(2)
  .stores({ state: "" })
  .upgrade((tx) =>
    tx
      .table("state")
      .toCollection()
      .modify({ version: 2, preferences: { defaultStore: "" } }),
  );
db.version(3)
  .stores({ state: "" })
  .upgrade(async (tx) => {
    const table = tx.table("state");
    const value = await table.get("local");
    if (value) await table.put(importData(value), "local");
  });
const table: Table<Data, string> = db.table("state");
const empty: Data = {
  active: null,
  version: 3,
  history: [],
  lists: [],
  preferences: { defaultStore: "" },
};

export async function read() {
  return importData((await table.get("local")) ?? empty);
}

export function save(previous: Data, next: Data) {
  return db.transaction("rw", table, async () => {
    if (JSON.stringify(await read()) !== JSON.stringify(backup.parse(previous)))
      throw Error("Houve alterações em outra aba. Reabra esta tela.");
    const result = backup.safeParse(next);
    if (!result.success) {
      const issue = result.error.issues[0];
      throw Error(
        issue.code === "custom"
          ? issue.message
          : "Revise campos, valores e quantidades. Use orçamento positivo ou deixe em branco.",
      );
    }
    await table.put(result.data, "local");
  });
}
