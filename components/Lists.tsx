import {
  type ShoppingList,
  type ShoppingListItem,
  brl,
  decimal,
  fmt,
} from "@/lib/domain";
import { Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "./ui/button";
import { Art, Confirm, EmptyState } from "./ui/feedback";
import { CurrencyInput, Form, Input, QuantityStepper } from "./ui/forms";

export function Lists({
  lists,
  edit,
  replace,
}: {
  lists: ShoppingList[];
  edit: (list?: ShoppingList) => void;
  replace: (lists: ShoppingList[]) => void;
}) {
  const createButton = (
    <Button onClick={() => edit()}>
      <Plus />
      Nova lista
    </Button>
  );
  return (
    <>
      {lists.length > 0 ? (
        createButton
      ) : (
        <EmptyState
          art="notes"
          title="O que está faltando?"
          note="Anote os produtos e marque cada um durante a feira."
        >
          {createButton}
        </EmptyState>
      )}
      {lists.map((list) => (
        <div className="row list-row" key={list.id}>
          <Art name="list" />
          <button className="grow" onClick={() => edit(list)}>
            {list.name}
            <small>
              {list.entries.length}{" "}
              {list.entries.length === 1 ? "item" : "itens"}
              {list.entries.length
                ? " · " +
                  list.entries
                    .slice(0, 2)
                    .map((e) => e.name.slice(0, 20))
                    .join(", ") +
                  (list.entries.length > 2 ? "…" : "")
                : ""}
            </small>
          </button>
          <Button
            variant="ghost"
            aria-label={"Duplicar " + list.name}
            onClick={() =>
              replace([
                ...lists,
                {
                  ...list,
                  id: crypto.randomUUID(),
                  name: list.name.slice(0, 150) + " (cópia)",
                },
              ])
            }
          >
            <Copy />
          </Button>
          <Confirm
            label={"Excluir " + list.name}
            title={"Excluir " + list.name + "?"}
            accept={() => replace(lists.filter((a) => a.id !== list.id))}
          >
            <Trash2 />
          </Confirm>
        </div>
      ))}
    </>
  );
}

export function ListEditor({
  list,
  commit,
}: {
  list?: ShoppingList;
  commit: (list: ShoppingList) => Promise<void>;
}) {
  const [entries, setEntries] = useState(list?.entries ?? []);
  const [entry, edit] = useState<ShoppingListItem | null>();
  const [name, setName] = useState(list?.name ?? "");
  if (entry !== undefined)
    return (
      <>
        <Form
          key={entry?.id ?? "new"}
          label="Salvar item"
          action={async (get) => {
            const next = {
              id: entry?.id ?? crypto.randomUUID(),
              name: get("name"),
              category: get("category"),
              note: get("note"),
              qty: decimal(get("qty"), 3),
              done: false,
              estimate: get("estimate") ? decimal(get("estimate")) : null,
            };
            if (!next.name || !next.qty)
              throw Error("Informe nome e quantidade positiva.");
            setEntries(
              entry
                ? entries.map((e) => (e.id === entry.id ? next : e))
                : [...entries, next],
            );
            edit(undefined);
          }}
        >
          <Input
            title="Nome do item"
            name="name"
            required
            defaultValue={entry?.name}
          />
          <QuantityStepper initial={entry ? fmt(entry.qty, 3) : "1"} />
          <details className="extra">
            <summary>Detalhes do item</summary>
            <div className="stack">
              <CurrencyInput
                title="Estimativa (R$)"
                name="estimate"
                defaultValue={fmt(entry?.estimate)}
              />
              <Input
                title="Categoria"
                name="category"
                defaultValue={entry?.category}
              />
              <Input
                title="Observação"
                name="note"
                defaultValue={entry?.note}
              />
            </div>
          </details>
        </Form>
        <Button variant="ghost" onClick={() => edit(undefined)}>
          Voltar à lista
        </Button>
      </>
    );
  return (
    <Form
      key="list"
      label="Salvar lista"
      action={() =>
        commit({ name, entries, id: list?.id ?? crypto.randomUUID() })
      }
    >
      <Input
        title="Nome da lista"
        value={name}
        required
        onChange={(e) => setName(e.target.value)}
      />
      <div className="list-items">
        {entries.map((e) => (
          <div className="row" key={e.id}>
            <button type="button" className="grow" onClick={() => edit(e)}>
              {fmt(e.qty, 3)} × {e.name}
              <small>
                {e.category} {e.estimate !== null && brl(e.estimate)} {e.note}
              </small>
            </button>
            <Button
              variant="ghost"
              aria-label="Editar item"
              onClick={() => edit(e)}
            >
              <Pencil />
            </Button>
            <Button
              variant="ghost"
              aria-label="Excluir item"
              onClick={() => setEntries(entries.filter((a) => a !== e))}
            >
              <Trash2 />
            </Button>
          </div>
        ))}
      </div>
      <Button variant="outline" onClick={() => edit(null)}>
        <Plus />
        Adicionar item
      </Button>
    </Form>
  );
}
