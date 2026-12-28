import {
  brl,
  change,
  dayLabel,
  fmt,
  subtotal,
  total,
  warning,
  type ShoppingItem,
  type ShoppingSession,
} from "@/lib/domain";
import { Camera, Pencil, Plus, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "./ui/button";
import { Art, Confirm, EmptyState, categories } from "./ui/feedback";
import { Checkbox } from "./ui/forms";

function BudgetIndicator({ sum, budget }: { sum: number; budget: number }) {
  const message = warning(sum, budget);
  return (
    <div className={sum > budget ? "exceeded" : ""}>
      <small>
        {sum > budget ? "Excedente" : "Disponível"} ·{" "}
        {brl(Math.abs(budget - sum))} de {brl(budget)}
      </small>
      <progress aria-label="Orçamento utilizado" value={sum} max={budget} />
      {message && <small role="status">{message}</small>}
    </div>
  );
}

export function Measure({ item }: { item: ShoppingItem }) {
  const { unit, qty, price, promo, minimum, discount } = item;
  const sale = promo !== null && qty >= minimum;
  const grams = unit === "kg" && qty < 1000;
  return (
    <small className="measure">
      <span>{grams ? qty + " g" : fmt(qty, 3) + " " + unit}</span> ·{" "}
      {brl(sale ? promo : price)}/{unit}
      {sale && <span className="offer">Oferta</span>}
      {discount > 0 && <span className="saving">− {brl(discount)}</span>}
      {item.link && " · na lista"}
    </small>
  );
}

function ProductRow({
  item,
  edit,
  remove,
}: {
  item: ShoppingItem;
  edit: () => void;
  remove: () => void;
}) {
  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -10 }}
      transition={{ duration: 0.15 }}
      className="row"
    >
      <button className="product grow" onClick={edit}>
        <Art name={categories[item.category] ?? "bag"} />
        <span>
          {item.name}
          <Measure item={item} />
        </span>
        <strong>{brl(subtotal(item))}</strong>
      </button>
      <Confirm
        label={"Remover " + item.name}
        title={"Remover " + item.name + "?"}
        accept={remove}
      >
        <Trash2 size={18} />
      </Confirm>
    </motion.div>
  );
}

export function Summary({
  session,
  detail,
}: {
  detail?: boolean;
  session: ShoppingSession | null;
}) {
  const sum = total(session?.items ?? []),
    budget = session?.budget ?? null;
  return (
    <div aria-live="polite" className="balance">
      <span>{session?.store || "Feira em andamento"}</span>
      {detail && session && (
        <small className="when">
          <time dateTime={session.purchaseDate}>
            {dayLabel(session.purchaseDate)}
          </time>
          {session.startedAt &&
            " · Início às " +
              new Date(session.startedAt).toLocaleTimeString("pt-BR", {
                hour: "2-digit",
                minute: "2-digit",
              })}
        </small>
      )}
      <motion.strong
        key={sum}
        initial={{ opacity: 0.5, y: 3 }}
        animate={{ opacity: 1, y: 0 }}
        className="amount"
      >
        {brl(sum)}
      </motion.strong>
      {budget ? (
        <BudgetIndicator sum={sum} budget={budget} />
      ) : (
        <small>Sem orçamento definido</small>
      )}
    </div>
  );
}

export function Cart({
  session,
  update,
  edit,
  scan,
  finish,
  configure,
}: {
  session: ShoppingSession;
  update: (session: ShoppingSession) => void;
  edit: (item?: ShoppingItem) => void;
  scan: () => void;
  finish: () => void;
  configure: () => void;
}) {
  const unitsCount =
    session.items
      .filter((item) => item.unit === "un")
      .reduce((a, item) => a + item.qty, 0) / 1000;
  return (
    <>
      <div className="checkout">
        <aside>
          <section className="summary between">
            <Art name="basket" />
            <Summary session={session} detail />
            <Button
              variant="ghost"
              aria-label="Editar feira"
              onClick={configure}
            >
              <Pencil />
            </Button>
          </section>
          <div className="pair my-4 cart-actions">
            <Button onClick={scan}>
              <Camera />
              Escanear
            </Button>
            <Button variant="outline" onClick={() => edit()}>
              <Plus />À mão
            </Button>
          </div>
        </aside>
        <section className="lines">
          {session.list && (
            <details className="shopping-list">
              <summary>
                <span>
                  {session.list.name}
                  <small>
                    {session.list.entries.filter((e) => e.done).length} de{" "}
                    {session.list.entries.length} adquiridos ·{" "}
                    {session.list.entries.filter((e) => !e.done).length}{" "}
                    pendentes
                  </small>
                </span>
              </summary>
              {[...session.list.entries]
                .sort((a, b) => Number(a.done) - Number(b.done))
                .map((e) => (
                  <Checkbox
                    key={e.id}
                    checked={e.done}
                    title={
                      fmt(e.qty, 3) +
                      " × " +
                      e.name +
                      (e.note ? " · " + e.note : "")
                    }
                    onChange={() =>
                      update({
                        ...session,
                        items: session.items.map((item) =>
                          item.link === e.id ? { ...item, link: null } : item,
                        ),
                        list: {
                          ...session.list!,
                          entries: session.list!.entries.map((row) =>
                            row.id === e.id ? { ...e, done: !e.done } : row,
                          ),
                        },
                      })
                    }
                  />
                ))}
            </details>
          )}
          <div className="between section">
            <h2>Carrinho</h2>
            <small>
              {session.items.length}{" "}
              {session.items.length === 1 ? "produto" : "produtos"}
              {unitsCount > 0 && " · " + unitsCount + " un."}
            </small>
          </div>
          {!session.items.length && (
            <EmptyState
              art="empty"
              title="Seu carrinho está vazio"
              note="Escaneie a etiqueta ou adicione um produto à mão."
            />
          )}
          <AnimatePresence initial={false}>
            {session.items.map((item) => (
              <ProductRow
                key={item.id}
                item={item}
                edit={() => edit(item)}
                remove={() => update(change(session, item.id))}
              />
            ))}
          </AnimatePresence>
          <Button
            className="w-full mt-6"
            disabled={!session.items.length}
            onClick={finish}
          >
            Finalizar feira
          </Button>
        </section>
      </div>
    </>
  );
}
