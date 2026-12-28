"use client";

import { Cart } from "@/components/Cart";
import { History, Receipt } from "@/components/History";
import { Home } from "@/components/Home";
import { ItemForm } from "@/components/ItemForm";
import { ListEditor, Lists } from "@/components/Lists";
import { Scanner, type Reading } from "@/components/Scanner";
import { Settings, Updates } from "@/components/Settings";
import { CheckoutForm, ShoppingForm } from "@/components/ShoppingForms";
import { Button } from "@/components/ui/button";
import {
  Art,
  BottomSheet,
  EmptyState,
  InlineAlert,
  Skeleton,
  Toast,
} from "@/components/ui/feedback";
import { appName } from "@/lib/config";
import { read, save } from "@/lib/db";
import {
  brl,
  change,
  createSession,
  type Data,
  type ShoppingItem,
  type ShoppingList,
  type ShoppingSession,
} from "@/lib/domain";
import { useLiveQuery } from "dexie-react-hooks";
import {
  History as Clock,
  Settings as Gear,
  House,
  ListChecks,
  ShoppingBasket,
} from "lucide-react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { useEffect, useState } from "react";

const tabs = ["Início", "Feira", "Lista", "Histórico"] as const;
const icons = [House, ShoppingBasket, ListChecks, Clock];

type Tab = (typeof tabs)[number];

function BottomNavigation({
  tab,
  go,
}: {
  tab: Tab;
  go: (targetTab: Tab) => void;
}) {
  return (
    <nav aria-label="Principal">
      {tabs.map((targetTab, index) => {
        const Icon = icons[index];
        return (
          <button
            key={targetTab}
            aria-current={targetTab === tab ? "page" : undefined}
            onClick={() => go(targetTab)}
          >
            <Icon size={21} strokeWidth={targetTab === tab ? 2 : 1.65} />
            {targetTab}
            {targetTab === tab && (
              <motion.span layoutId="marker" className="marker" />
            )}
          </button>
        );
      })}
    </nav>
  );
}

type Modal =
  | {
      kind:
        | "Configurações"
        | "Nova feira"
        | "Editar feira"
        | "Finalizar feira"
        | "Scanner";
    }
  | { kind: "Produto"; item?: ShoppingItem; reading?: Reading }
  | { kind: "Lista"; list?: ShoppingList }
  | { kind: "Recibo"; session: ShoppingSession };

const savedMessages: Partial<Record<Modal["kind"], string>> = {
  Produto: "Produto salvo",
  Lista: "Lista salva",
  Configurações: "Dados salvos",
};

function modalTitle(modal: Modal) {
  switch (modal.kind) {
    case "Recibo":
      return modal.session.store || "Recibo";
    case "Produto":
      if (modal.reading) return "Conferir leitura";
      return modal.item ? "Editar produto" : "Adicionar produto";
    case "Lista":
      return modal.list ? "Editar lista" : "Nova lista";
    default:
      return modal.kind;
  }
}

export default function Page() {
  const result = useLiveQuery(() => read().catch(() => null));
  if (result === undefined) return <Skeleton />;
  if (!result)
    return (
      <main>
        Falha ao abrir os dados locais. Verifique as permissões de
        armazenamento.{" "}
        <Button onClick={() => location.reload()}>Tentar novamente</Button>
      </main>
    );
  return <App data={result} />;
}

function App({ data }: { data: Data }) {
  const [tab, navigate] = useState<Tab>("Início");
  const [modal, setModal] = useState<Modal>();
  const [snapshot, setSnapshot] = useState<Data>();
  const [error, setError] = useState("");
  const [toast, setToast] = useState<{ text: string; id: number }>();
  const [completed, setCompleted] = useState<string>();
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    function sync() {
      setOffline(!navigator.onLine);
    }
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);
  const activeSession = data.active;
  function show(next?: Modal, base = data) {
    setSnapshot(next ? base : undefined);
    setModal(next);
  }

  function go(targetTab: Tab) {
    setCompleted(undefined);
    navigate(targetTab);
    show(undefined);
    setError("");
    if (tab !== targetTab || modal?.kind === "Produto") window.scrollTo(0, 0);
  }

  async function commit(next: Data, targetTab = tab) {
    await save(snapshot ?? data, next);
    const text = modal && savedMessages[modal.kind];
    if (text) setToast({ id: Date.now(), text });
    go(targetTab);
  }

  function run(next: Data, targetTab = tab, after?: Modal) {
    commit(next, targetTab)
      .then(() => show(after, next))
      .catch(() =>
        setError("Não foi possível salvar. Reabra a tela e confira os dados."),
      );
  }

  async function completePurchase(paid: number, payment: string) {
    if (!activeSession) return;
    const completedSession = {
      ...activeSession,
      finishedAt: new Date().toISOString(),
      paid,
      payment,
    };
    await commit(
      { ...data, active: null, history: [completedSession, ...data.history] },
      "Histórico",
    );
    const count = activeSession.items.length;
    setCompleted(
      brl(paid) +
        " pagos · " +
        count +
        " " +
        (count === 1 ? "produto" : "produtos"),
    );
  }

  function scan() {
    if (activeSession) show({ kind: "Scanner" });
    else
      run({ ...data, active: createSession(data) }, "Feira", {
        kind: "Scanner",
      });
  }

  function open(session: ShoppingSession) {
    show({ kind: "Recibo", session });
  }

  function start() {
    if (activeSession) go("Feira");
    else show({ kind: "Nova feira" });
  }

  const edit = (item?: ShoppingItem) => show({ kind: "Produto", item });
  return (
    <MotionConfig reducedMotion="user">
      <header>
        <div className="bar between">
          <button className="brand" onClick={() => go("Início")}>
            <span />
            {appName}
          </button>
          <BottomNavigation tab={tab} go={go} />
          <Button
            variant="ghost"
            aria-label="Configurações"
            onClick={() => show({ kind: "Configurações" })}
          >
            <Gear />
          </Button>
        </div>
      </header>
      <main>
        <Updates />
        {toast && <Toast key={toast.id} text={toast.text} />}
        {offline && (
          <InlineAlert info>
            Sem conexão · registro manual disponível
          </InlineAlert>
        )}
        {error && <InlineAlert>{error}</InlineAlert>}
        <motion.div
          key={tab}
          initial={{ opacity: 0.8, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
        >
          {tab !== "Início" && !(tab === "Feira" && activeSession) && (
            <h1 className="heading">
              {tab === "Lista" ? "Minhas listas" : tab}
            </h1>
          )}
          {tab === "Início" && (
            <Home
              data={data}
              start={start}
              lists={() => go("Lista")}
              history={() => go("Histórico")}
              open={open}
              scan={scan}
            />
          )}
          {tab === "Feira" &&
            (activeSession ? (
              <Cart
                session={activeSession}
                edit={edit}
                scan={scan}
                update={(active) => run({ ...data, active })}
                finish={() => show({ kind: "Finalizar feira" })}
                configure={() => show({ kind: "Editar feira" })}
              />
            ) : (
              <EmptyState
                art="empty"
                title="Sua próxima feira"
                note="Defina um orçamento ou comece com uma lista."
              >
                <Button onClick={start}>Iniciar feira</Button>
              </EmptyState>
            ))}
          {tab === "Lista" && (
            <Lists
              lists={data.lists}
              edit={(list) => show({ kind: "Lista", list })}
              replace={(lists) => run({ ...data, lists })}
            />
          )}
          {tab === "Histórico" && (
            <>
              {completed && (
                <motion.div
                  className="success"
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                >
                  <Art name="done" />
                  <div>
                    <h2>Feira concluída!</h2>
                    <p>{completed}</p>
                  </div>
                </motion.div>
              )}
              <History sessions={data.history} open={open} />
            </>
          )}
        </motion.div>
      </main>
      <AnimatePresence mode="wait">
        {modal && (
          <BottomSheet
            full={["Scanner", "Configurações", "Nova feira"].includes(
              modal.kind,
            )}
            key={modal.kind}
            title={modalTitle(modal)}
            close={() => show(undefined)}
          >
            {error && <InlineAlert>{error}</InlineAlert>}
            {modal.kind === "Configurações" && (
              <Settings data={data} commit={(next) => commit(next, "Início")} />
            )}
            {(modal.kind === "Nova feira" || modal.kind === "Editar feira") && (
              <ShoppingForm
                data={data}
                save={(next) => commit(next, "Feira")}
                discard={() => run({ ...data, active: null }, "Início")}
              />
            )}
            {modal.kind === "Scanner" && (
              <Scanner
                offline={offline}
                onRead={(reading) =>
                  show({ kind: "Produto", reading }, snapshot)
                }
                manual={() => show({ kind: "Produto" }, snapshot)}
              />
            )}
            {modal.kind === "Produto" && (
              <ItemForm
                data={data}
                item={modal.item}
                reading={modal.reading}
                commit={async (item, again) => {
                  const next = {
                    ...data,
                    active: change(
                      activeSession ?? createSession(data),
                      item.id,
                      item,
                    ),
                  };
                  await commit(next, "Feira");
                  if (again) show({ kind: "Scanner" }, next);
                }}
              />
            )}
            {modal.kind === "Finalizar feira" && activeSession && (
              <CheckoutForm
                session={activeSession}
                complete={completePurchase}
              />
            )}
            {modal.kind === "Lista" && (
              <ListEditor
                list={modal.list}
                commit={(l) =>
                  commit({
                    ...data,
                    lists: modal.list
                      ? data.lists.map((x) => (x.id === l.id ? l : x))
                      : [...data.lists, l],
                  })
                }
              />
            )}
            {modal.kind === "Recibo" && (
              <Receipt
                session={modal.session}
                correct={(day) =>
                  run({
                    ...data,
                    history: data.history.map((row) =>
                      row.id === modal.session.id
                        ? { ...row, purchaseDate: day }
                        : row,
                    ),
                  })
                }
                copy={
                  activeSession
                    ? undefined
                    : () =>
                        run(
                          {
                            ...data,
                            active: {
                              ...modal.session,
                              ...createSession(data),
                              store: modal.session.store,
                              budget: modal.session.budget,
                              list: modal.session.list,
                              items: modal.session.items.map((i) => ({
                                ...i,
                                promo: null,
                                condition: "",
                                discount: 0,
                              })),
                            },
                          },
                          "Feira",
                        )
                }
              />
            )}
          </BottomSheet>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
