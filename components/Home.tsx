import { ArrowUpRight, ArrowRight } from "lucide-react";
import type { Data, ShoppingSession } from "@/lib/domain";
import { Art } from "./ui/feedback";
import { Summary } from "./Cart";
import { Button } from "./ui/button";
import { History } from "./History";
export function ShoppingCard({
  session,
  start,
}: {
  session: Data["active"];
  start: () => void;
}) {
  const action = session ? "Continuar feira" : "Iniciar feira";
  return (
    <section className={"hero " + (session ? "active" : "")}>
      <div className="basket" />
      {session ? (
        <Summary session={session} />
      ) : (
        <h2>
          Vamos fazer
          <br />a feira?
        </h2>
      )}
      <Button className="start" onClick={start}>
        {action}
        <ArrowRight size={18} />
      </Button>
    </section>
  );
}
export function Home({
  data,
  start,
  scan,
  lists,
  history,
  open,
}: {
  data: Data;
  start: () => void;
  scan: () => void;
  lists: () => void;
  history: () => void;
  open: (s: ShoppingSession) => void;
}) {
  const today = new Date(),
    hour = today.getHours();
  return (
    <>
      <div className="between heading">
        <h1>
          {hour < 5
            ? "Boa noite"
            : hour < 12
              ? "Bom dia"
              : hour < 18
                ? "Boa tarde"
                : "Boa noite"}
          !
          <Art name={hour >= 18 || hour < 5 ? "moon" : "sun"} />
        </h1>
        <span className="today">
          {today.toLocaleDateString("pt-BR", {
            weekday: "long",
            day: "numeric",
            month: "long",
          })}
        </span>
      </div>
      <ShoppingCard session={data.active} start={start} />
      <div className="pair shortcuts">
        <button onClick={scan}>
          <span className="camera" />
          <span>
            Escanear<small>Produto e preço</small>
          </span>
          <ArrowUpRight />
        </button>
        <button onClick={lists}>
          <span className="list" />
          <span>
            Minhas listas
            <small>
              {data.lists.length
                ? data.lists.length +
                  (data.lists.length === 1 ? " salva" : " salvas")
                : "Criar uma lista"}
            </small>
          </span>
          <ArrowUpRight />
        </button>
      </div>
      <div className="between section">
        <h2>Compras recentes</h2>
        <Button variant="ghost" onClick={history}>
          Ver todas <ArrowRight size={16} />
        </Button>
      </div>
      <History
        recent
        sessions={[...data.history]
          .sort((a, b) => b.purchaseDate.localeCompare(a.purchaseDate))
          .slice(0, 3)}
        open={open}
      />
    </>
  );
}
