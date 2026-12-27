import { useState } from "react";
import { ChevronRight, Copy } from "lucide-react";
import { type ShoppingSession, brl, total, subtotal } from "@/lib/domain";
import { Measure } from "./Cart";
import { Button } from "./ui/button";
import { EmptyState } from "./ui/feedback";
import { dayLabel } from "@/lib/domain";
import { Select, SearchField, DatePicker } from "./ui/forms";
const date = (s: ShoppingSession) => dayLabel(s.purchaseDate);
export function History({
  sessions,
  open,
  recent = false,
}: {
  sessions: ShoppingSession[];
  open: (s: ShoppingSession) => void;
  recent?: boolean;
}) {
  const [query, search] = useState(""),
    [month, filter] = useState("");
  const ordered = [...sessions].sort((a, b) =>
    b.purchaseDate.localeCompare(a.purchaseDate),
  );
  const months = Array.from(
    new Set(ordered.map((s) => s.purchaseDate.slice(0, 7))),
  );
  const results = ordered.filter(
    (s) =>
      [s.store, ...s.items.map((i) => i.name)]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (!month || s.purchaseDate.slice(0, 7) === month),
  );
  const current = month || results[0]?.purchaseDate.slice(0, 7);
  const rows = results.filter((s) => s.purchaseDate.startsWith(current));
  return (
    <>
      {" "}
      {!recent && rows.length > 0 && (
        <section className="month">
          <span>
            {new Date(current + "-01T12:00").toLocaleDateString("pt-BR", {
              month: "long",
              year: "numeric",
            })}
            <small>
              {rows.length} {rows.length === 1 ? "compra" : "compras"}
              {query ? " na busca" : ""}
            </small>
          </span>
          <strong>{brl(rows.reduce((sum, s) => sum + s.paid!, 0))}</strong>
        </section>
      )}
      {!recent && (
        <div className="filters">
          <SearchField value={query} change={search} />
          <Select
            aria-label="Mês"
            value={month}
            onChange={(e) => filter(e.target.value)}
          >
            <option value="">Todos os meses</option>
            {months.map((m) => (
              <option key={m} value={m}>
                {new Date(m + "-01T12:00").toLocaleDateString("pt-BR", {
                  month: "long",
                  year: "numeric",
                })}
              </option>
            ))}
          </Select>
        </div>
      )}
      {!results.length && (
        <div className={recent ? "compact" : ""}>
          <EmptyState
            art="slips"
            title={
              sessions.length
                ? "Nenhuma feira encontrada"
                : "Nenhuma feira finalizada"
            }
            note={
              sessions.length
                ? "Revise os filtros."
                : "Seus recibos ficam guardados aqui."
            }
          />
        </div>
      )}
      {results.map((s, k) => (
        <div key={s.id}>
          {!recent && s.purchaseDate !== results[k - 1]?.purchaseDate && (
            <h3 className="group-date">{date(s)}</h3>
          )}
          <button key={s.id} className="row w-full" onClick={() => open(s)}>
            <span className="receipt" />
            <span className="grow">
              {s.store || "Feira"}
              <small>
                {recent ? date(s) + " · " : s.payment ? s.payment + " · " : ""}{" "}
                {s.items.length} {s.items.length === 1 ? "produto" : "produtos"}
              </small>
            </span>
            <span className={s.paid! > 9999999 ? "big-price" : "price"}>
              {brl(s.paid!)}
            </span>
            <ChevronRight size={18} />
          </button>
        </div>
      ))}
    </>
  );
}
export function Receipt({
  session: s,
  copy,
  correct,
}: {
  session: ShoppingSession;
  correct: (day: string) => void;
  copy?: () => void;
}) {
  const sum = total(s.items);
  const [day, set] = useState(s.purchaseDate);
  return (
    <>
      <article className="ticket">
        <p>
          {date(s)} · {s.payment || "Pagamento não informado"}
        </p>
        {s.items.map((i) => (
          <div className="row" key={i.id}>
            <span className="grow">
              {i.name} {i.brand} {i.pack}
              <Measure item={i} />
            </span>
            {brl(subtotal(i))}
          </div>
        ))}
        <div className="totals">
          <p>
            Estimativa <span>{brl(sum)}</span>
          </p>
          <h3>
            Pago <span>{brl(s.paid!)}</span>
          </h3>
          <p>
            Diferença <span>{brl(s.paid! - sum)}</span>
          </p>
          <small>
            {s.paid === sum
              ? "Valor igual à estimativa"
              : s.paid! > sum
                ? "Acima da estimativa"
                : "Abaixo da estimativa"}
          </small>
        </div>
      </article>
      <details className="extra my-4">
        <summary>Data e horários</summary>
        <DatePicker initial={day} change={set} />
        {day !== s.purchaseDate && (
          <Button onClick={() => correct(day)}>Corrigir data</Button>
        )}
        {Object.entries({
          Criação: s.createdAt,
          Início: s.startedAt,
          Conclusão: s.finishedAt,
        }).map(([label, time]) => (
          <small key={label}>
            {label} ·{" "}
            {time ? new Date(time).toLocaleString("pt-BR") : "Sem registro"}
          </small>
        ))}
      </details>
      {copy ? (
        <Button onClick={copy}>
          <Copy />
          Repetir feira
        </Button>
      ) : (
        <p>Finalize a feira atual para repetir esta compra.</p>
      )}
    </>
  );
}
