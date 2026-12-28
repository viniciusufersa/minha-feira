import {
  type ShoppingSession,
  brl,
  dayLabel,
  localDay,
  subtotal,
  total,
} from "@/lib/domain";
import { ChevronRight, Copy } from "lucide-react";
import { useState } from "react";
import { Measure } from "./Cart";
import { Button } from "./ui/button";
import { DatePicker } from "./ui/DatePicker";
import { EmptyState } from "./ui/feedback";
import { SearchField, Select } from "./ui/forms";

const date = (session: ShoppingSession) => dayLabel(session.purchaseDate);

function monthLabel(month: string) {
  return new Date(month + "-01T12:00").toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });
}

export function History({
  sessions,
  open,
  recent = false,
}: {
  sessions: ShoppingSession[];
  open: (session: ShoppingSession) => void;
  recent?: boolean;
}) {
  const [query, search] = useState("");
  const [month, filter] = useState("");
  const ordered = [...sessions].sort((a, b) =>
    b.purchaseDate.localeCompare(a.purchaseDate),
  );
  const months = Array.from(
    new Set(ordered.map((session) => session.purchaseDate.slice(0, 7))),
  );
  const results = ordered.filter(
    (session) =>
      [session.store, ...session.items.map((item) => item.name)]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (!month || session.purchaseDate.slice(0, 7) === month),
  );
  const currentMonth = month || results[0]?.purchaseDate.slice(0, 7);
  const monthlyPurchases = results.filter((session) =>
    session.purchaseDate.startsWith(currentMonth),
  );
  return (
    <>
      {" "}
      {!recent && monthlyPurchases.length > 0 && (
        <section className="month">
          <span>
            {monthLabel(currentMonth)}
            <small>
              {monthlyPurchases.length}{" "}
              {monthlyPurchases.length === 1 ? "compra" : "compras"}
              {query ? " na busca" : ""}
            </small>
          </span>
          <strong>
            {brl(
              monthlyPurchases.reduce((sum, session) => sum + session.paid!, 0),
            )}
          </strong>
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
            {months.map((month) => (
              <option key={month} value={month}>
                {monthLabel(month)}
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
      {results.map((session, index) => (
        <div key={session.id}>
          {!recent &&
            session.purchaseDate !== results[index - 1]?.purchaseDate && (
              <h3 className="group-date">{date(session)}</h3>
            )}
          <button
            key={session.id}
            className="row w-full"
            onClick={() => open(session)}
          >
            <span className="receipt" />
            <span className="grow">
              {session.store || "Feira"}
              <small>
                {recent
                  ? date(session) + " · "
                  : session.payment
                    ? session.payment + " · "
                    : ""}{" "}
                {session.items.length}{" "}
                {session.items.length === 1 ? "produto" : "produtos"}
              </small>
            </span>
            <span className={session.paid! > 9999999 ? "big-price" : "price"}>
              {brl(session.paid!)}
            </span>
            <ChevronRight size={18} />
          </button>
        </div>
      ))}
    </>
  );
}

function purchaseDuration(start: string | null, finish: string | null) {
  if (!start || !finish) return null;
  const minutes = Math.floor((Date.parse(finish) - Date.parse(start)) / 60_000);
  if (!Number.isFinite(minutes) || minutes < 0) return null;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return [hours && `${hours} h`, (remainder || !hours) && `${remainder} min`]
    .filter(Boolean)
    .join(" ");
}

export function Receipt({
  session,
  copy,
  correct,
}: {
  session: ShoppingSession;
  correct: (day: string) => void;
  copy?: () => void;
}) {
  const sum = total(session.items);
  const [day, setDay] = useState(session.purchaseDate);
  const events = [
    { label: "Criação da feira", at: session.createdAt, complete: false },
    { label: "Início da compra", at: session.startedAt, complete: false },
    { label: "Compra concluída", at: session.finishedAt, complete: true },
  ];
  const duration = purchaseDuration(session.startedAt, session.finishedAt);
  return (
    <>
      <article className="ticket">
        <p>
          {date(session)} · {session.payment || "Pagamento não informado"}
        </p>
        {session.items.map((item) => (
          <div className="row" key={item.id}>
            <span className="grow">
              {item.name} {item.brand} {item.pack}
              <Measure item={item} />
            </span>
            <span className="receipt-value">{brl(subtotal(item))}</span>
          </div>
        ))}
        <div className="totals">
          <p>
            Estimativa <span className="receipt-value">{brl(sum)}</span>
          </p>
          <h3>
            Pago <span className="receipt-value">{brl(session.paid!)}</span>
          </h3>
          <p>
            Diferença{" "}
            <span className="receipt-value">{brl(session.paid! - sum)}</span>
          </p>
          <small>
            {session.paid === sum
              ? "Valor igual à estimativa"
              : session.paid! > sum
                ? "Acima da estimativa"
                : "Abaixo da estimativa"}
          </small>
        </div>
      </article>
      <details className="extra my-4">
        <summary>Data e horários</summary>
        <DatePicker initial={day} change={setDay} />
        {day !== session.purchaseDate && (
          <Button onClick={() => correct(day)}>Corrigir data</Button>
        )}
        <ol className="receipt-timeline">
          {events.map(({ label, at, complete }) => {
            const time = at ? new Date(at) : null;
            const eventDay = time ? localDay(time) : null;
            return (
              <li key={label} className={complete ? "complete" : undefined}>
                <span className="receipt-event-label">
                  {label}
                  {eventDay && eventDay !== day && (
                    <small>{dayLabel(eventDay)}</small>
                  )}
                </span>
                {time ? (
                  <time dateTime={at ?? undefined}>
                    {time.toLocaleTimeString("pt-BR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </time>
                ) : (
                  <span className="receipt-event-missing">Sem registro</span>
                )}
              </li>
            );
          })}
        </ol>
        {duration && (
          <small className="receipt-duration">
            Duração da compra · {duration}
          </small>
        )}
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
