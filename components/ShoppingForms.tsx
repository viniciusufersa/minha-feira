import {
  type Data,
  type ShoppingSession,
  brl,
  createSession,
  decimal,
  fmt,
  total,
} from "@/lib/domain";
import { DatePicker } from "./ui/DatePicker";
import { Art, Confirm } from "./ui/feedback";
import { CurrencyInput, Form, Input, Payment, Select } from "./ui/forms";

export function ShoppingForm({
  data,
  save,
  discard,
}: {
  data: Data;
  save: (next: Data) => Promise<void>;
  discard: () => void;
}) {
  const session = data.active;
  return (
    <Form
      label={session ? "Salvar feira" : "Começar"}
      action={(get) => {
        const list =
          get("list") === session?.list?.id
            ? session.list
            : (data.lists.find((savedList) => savedList.id === get("list")) ??
              null);
        const base = session ?? createSession(data);
        return save({
          ...data,
          active: {
            ...base,
            purchaseDate: get("purchaseDate"),
            store: get("store"),
            budget: get("budget") ? decimal(get("budget")) : null,
            list,
            items: base.items.map((item) =>
              list === session?.list ? item : { ...item, link: null },
            ),
          },
        });
      }}
    >
      <div className="opening">
        <Art name="date" />
        <span>
          {session ? "Detalhes da feira" : "Tudo pronto para começar?"}
        </span>
      </div>
      <DatePicker initial={session?.purchaseDate} />
      <Input
        title="Estabelecimento"
        name="store"
        defaultValue={session?.store ?? data.preferences.defaultStore}
      />
      <CurrencyInput
        title="Orçamento (R$)"
        name="budget"
        defaultValue={fmt(session?.budget)}
      />
      <Select
        title="Lista de compras"
        name="list"
        defaultValue={session?.list?.id ?? ""}
      >
        <option value="">Sem lista</option>
        {session?.list && (
          <option value={session.list.id}>{session.list.name}</option>
        )}
        {data.lists
          .filter((savedList) => savedList.id !== session?.list?.id)
          .map((savedList) => (
            <option key={savedList.id} value={savedList.id}>
              {savedList.name}
            </option>
          ))}
      </Select>
      {session?.list && (
        <small>Trocar a lista remove as marcações desta feira.</small>
      )}
      {session && !session.items.length && (
        <Confirm
          label="Encerrar feira vazia"
          title="Encerrar esta feira vazia?"
          accept={discard}
        >
          Encerrar feira vazia
        </Confirm>
      )}
    </Form>
  );
}

export function CheckoutForm({
  session,
  complete,
}: {
  session: ShoppingSession;
  complete: (paid: number, payment: string) => Promise<void>;
}) {
  return (
    <Form
      label="Concluir compra"
      action={(get) => complete(decimal(get("paid")), get("payment"))}
    >
      <div className="opening">
        <Art name="slips" />
        <span>
          Estimativa<strong>{brl(total(session.items))}</strong>
        </span>
      </div>
      <CurrencyInput title="Valor pago (R$)" required name="paid" />
      <Payment />
    </Form>
  );
}
