"use client";
import { useState, useEffect } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  House,
  ShoppingBasket,
  ListChecks,
  History as Clock,
  Settings as Gear,
} from "lucide-react";
import { motion, MotionConfig } from "motion/react";
import { appName } from "@/lib/config";
import {
  type Data,
  type ShoppingSession,
  type ShoppingList,
  type ShoppingItem,
  decimal,
  timestamps,
  fmt,
  brl,
  total,
  change,
} from "@/lib/domain";
import { read, save } from "@/lib/db";
import { Field, Form, DatePicker, Select } from "@/components/ui/forms";
import {
  BottomSheet,
  Art,
  Confirm,
  EmptyState,
  Skeleton,
  InlineAlert,
  Toast,
} from "@/components/ui/feedback";
import { AnimatePresence } from "motion/react";
import { Button } from "@/components/ui/button";
import { Cart, ItemForm } from "@/components/Cart";
import { History, Receipt } from "@/components/History";
import { Lists, ListEditor } from "@/components/Lists";
import { Home } from "@/components/Home";
import { Payment } from "@/components/ui/forms";
import { Scanner, type Reading } from "@/components/Scanner";
import { Settings, Updates } from "@/components/Settings";
const tabs = ["Início", "Feira", "Lista", "Histórico"] as const;
const icons = [House, ShoppingBasket, ListChecks, Clock];
type Tab = (typeof tabs)[number];
function BottomNavigation({ tab, go }: { tab: Tab; go: (t: Tab) => void }) {
  return (
    <nav aria-label="Principal">
      {tabs.map((t, index) => {
        const Icon = icons[index];
        return (
          <button
            key={t}
            aria-current={t === tab ? "page" : undefined}
            onClick={() => go(t)}
          >
            <Icon size={21} strokeWidth={t === tab ? 2 : 1.65} />
            {t}
            {t === tab && <motion.span layoutId="marker" className="marker" />}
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
function create(data: Data): ShoppingSession {
  return {
    id: crypto.randomUUID(),
    store: data.preferences.defaultStore,
    budget: null,
    list: null,
    ...timestamps(),
    paid: null,
    payment: "",
    items: [],
  };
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
  const [tab, navigate] = useState<Tab>("Início"),
    [modal, setModal] = useState<Modal>(),
    [snapshot, freeze] = useState<Data>(),
    [error, report] = useState("");
  const [toast, tell] = useState<{ text: string; id: number }>();
  const [completed, finish] = useState<string>();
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
  const s = data.active;
  function show(next?: Modal, base = data) {
    freeze(next ? base : undefined);
    setModal(next);
  }
  function go(t: Tab) {
    finish(undefined);
    navigate(t);
    show(undefined);
    report("");
    if (tab !== t || modal?.kind === "Produto") window.scrollTo(0, 0);
  }
  async function commit(next: Data, t = tab) {
    await save(snapshot ?? data, next);
    if (
      modal?.kind === "Produto" ||
      modal?.kind === "Lista" ||
      modal?.kind === "Configurações"
    )
      tell({
        id: Date.now(),
        text:
          modal.kind === "Produto"
            ? "Produto salvo"
            : modal.kind === "Lista"
              ? "Lista salva"
              : "Dados salvos",
      });
    go(t);
  }
  function run(next: Data, t = tab, after?: Modal) {
    commit(next, t)
      .then(() => show(after, next))
      .catch(() =>
        report("Não foi possível salvar. Reabra a tela e confira os dados."),
      );
  }
  function scan() {
    if (s) show({ kind: "Scanner" });
    else run({ ...data, active: create(data) }, "Feira", { kind: "Scanner" });
  }
  function open(session: ShoppingSession) {
    show({ kind: "Recibo", session });
  }
  function start() {
    if (s) go("Feira");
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
          {tab !== "Início" && !(tab === "Feira" && s) && (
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
            (s ? (
              <Cart
                session={s}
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
            title={
              modal.kind === "Recibo"
                ? modal.session.store || "Recibo"
                : modal.kind === "Produto"
                  ? modal.reading
                    ? "Conferir leitura"
                    : modal.item
                      ? "Editar produto"
                      : "Adicionar produto"
                  : modal.kind === "Lista"
                    ? modal.list
                      ? "Editar lista"
                      : "Nova lista"
                    : modal.kind
            }
            close={() => show(undefined)}
          >
            {error && <InlineAlert>{error}</InlineAlert>}
            {modal.kind === "Configurações" && (
              <Settings data={data} commit={(next) => commit(next, "Início")} />
            )}
            {(modal.kind === "Nova feira" || modal.kind === "Editar feira") && (
              <Form
                label={s ? "Salvar feira" : "Começar"}
                action={(get) => {
                  const list =
                    get("list") === s?.list?.id
                      ? s.list
                      : (data.lists.find((l) => l.id === get("list")) ?? null);
                  const base = s ?? create(data);
                  return commit(
                    {
                      ...data,
                      active: {
                        ...base,
                        purchaseDate: get("purchaseDate"),
                        store: get("store"),
                        budget: get("budget") ? decimal(get("budget")) : null,
                        list,
                        items: base.items.map((i) =>
                          list === s?.list ? i : { ...i, link: null },
                        ),
                      },
                    },
                    "Feira",
                  );
                }}
              >
                <div className="opening">
                  <Art name="date" />
                  <span>
                    {s ? "Detalhes da feira" : "Tudo pronto para começar?"}
                  </span>
                </div>
                <DatePicker initial={s?.purchaseDate} />
                <Field
                  title="Estabelecimento"
                  name="store"
                  defaultValue={s?.store ?? data.preferences.defaultStore}
                />
                <Field
                  title="Orçamento (R$)"
                  name="budget"
                  inputMode="decimal"
                  defaultValue={fmt(s?.budget)}
                />
                <Select
                  title="Lista de compras"
                  name="list"
                  defaultValue={s?.list?.id ?? ""}
                >
                  <option value="">Sem lista</option>
                  {s?.list && <option value={s.list.id}>{s.list.name}</option>}
                  {data.lists
                    .filter((l) => l.id !== s?.list?.id)
                    .map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                </Select>
                {s?.list && (
                  <small>Trocar a lista remove as marcações desta feira.</small>
                )}
                {s && !s.items.length && (
                  <Confirm
                    label="Encerrar feira vazia"
                    title="Encerrar esta feira vazia?"
                    accept={() => run({ ...data, active: null }, "Início")}
                  >
                    Encerrar feira vazia
                  </Confirm>
                )}
              </Form>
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
                    active: change(s ?? create(data), item.id, item),
                  };
                  await commit(next, "Feira");
                  if (again) show({ kind: "Scanner" }, next);
                }}
              />
            )}
            {modal.kind === "Finalizar feira" && s && (
              <Form
                label="Concluir compra"
                action={(get) =>
                  commit(
                    {
                      ...data,
                      active: null,
                      history: [
                        {
                          ...s,
                          finishedAt: new Date().toISOString(),
                          paid: decimal(get("paid")),
                          payment: get("payment"),
                        },
                        ...data.history,
                      ],
                    },
                    "Histórico",
                  ).then(() =>
                    finish(
                      brl(decimal(get("paid"))) +
                        " pagos · " +
                        s.items.length +
                        " " +
                        (s.items.length === 1 ? "produto" : "produtos"),
                    ),
                  )
                }
              >
                <div className="opening">
                  <Art name="slips" />
                  <span>
                    Estimativa<strong>{brl(total(s.items))}</strong>
                  </span>
                </div>
                <Field
                  title="Valor pago (R$)"
                  required
                  name="paid"
                  inputMode="decimal"
                />
                <Payment />
              </Form>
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
                  s
                    ? undefined
                    : () =>
                        run(
                          {
                            ...data,
                            active: {
                              ...modal.session,
                              ...create(data),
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
