import { useState } from "react";
import { Copy, Plus, Trash2, Pencil } from "lucide-react";
import {
  type ShoppingList,
  type ShoppingListItem,
  decimal,
  fmt,
  brl,
} from "@/lib/domain";
import { EmptyState, Art, Confirm } from "./ui/feedback";
import { Button } from "./ui/button";
import { Form, Field, QuantityStepper } from "./ui/forms";
export function Lists({
  lists,
  edit,
  replace,
}: {
  lists: ShoppingList[];
  edit: (list?: ShoppingList) => void;
  replace: (lists: ShoppingList[]) => void;
}) {
  return (
    <>
      {lists.length > 0 && (
        <Button onClick={() => edit()}>
          <Plus />
          Nova lista
        </Button>
      )}
      {!lists.length && (
        <EmptyState
          art="notes"
          title="O que está faltando?"
          note="Anote os produtos e marque cada um durante a feira."
        >
          <Button onClick={() => edit()}>
            <Plus />
            Nova lista
          </Button>
        </EmptyState>
      )}
      {lists.map((l) => (
        <div className="row list-row" key={l.id}>
          <Art name="list" />
          <button className="grow" onClick={() => edit(l)}>
            {l.name}
            <small>
              {l.entries.length} {l.entries.length === 1 ? "item" : "itens"}
              {l.entries.length
                ? " · " +
                  l.entries
                    .slice(0, 2)
                    .map((e) => e.name.slice(0, 20))
                    .join(", ") +
                  (l.entries.length > 2 ? "…" : "")
                : ""}
            </small>
          </button>
          <Button
            variant="ghost"
            aria-label={"Duplicar " + l.name}
            onClick={() =>
              replace([
                ...lists,
                {
                  ...l,
                  id: crypto.randomUUID(),
                  name: l.name.slice(0, 150) + " (cópia)",
                },
              ])
            }
          >
            <Copy />
          </Button>
          <Confirm
            label={"Excluir " + l.name}
            title={"Excluir " + l.name + "?"}
            accept={() => replace(lists.filter((a) => a.id !== l.id))}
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
  commit: (l: ShoppingList) => Promise<void>;
}) {
  const [entries, set] = useState(list?.entries ?? []),
    [entry, edit] = useState<ShoppingListItem | null>();
  const [name, rename] = useState(list?.name ?? "");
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
            set(
              entry
                ? entries.map((e) => (e.id === entry.id ? next : e))
                : [...entries, next],
            );
            edit(undefined);
          }}
        >
          <Field
            title="Nome do item"
            name="name"
            required
            defaultValue={entry?.name}
          />
          <QuantityStepper initial={entry ? fmt(entry.qty, 3) : "1"} />
          <details className="extra">
            <summary>Detalhes do item</summary>
            <div className="stack">
              <Field
                title="Estimativa (R$)"
                inputMode="decimal"
                name="estimate"
                defaultValue={fmt(entry?.estimate)}
              />
              <Field
                title="Categoria"
                name="category"
                defaultValue={entry?.category}
              />
              <Field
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
      <Field
        title="Nome da lista"
        value={name}
        required
        onChange={(e) => rename(e.target.value)}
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
              onClick={() => set(entries.filter((a) => a !== e))}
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
