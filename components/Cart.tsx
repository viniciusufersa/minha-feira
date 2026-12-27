import { useState } from "react";
import { Camera, Plus, Trash2, Pencil } from "lucide-react";
import {
  brl,
  decimal,
  fmt,
  units,
  total,
  subtotal,
  prices,
  warning,
  change,
  type Data,
  type ShoppingSession,
  type ShoppingItem,
} from "@/lib/domain";
import { Button } from "./ui/button";
import { motion, AnimatePresence } from "motion/react";
import {
  EmptyState,
  Art,
  Confirm,
  RadioGroup,
  categories,
} from "./ui/feedback";
import { gross, dayLabel } from "@/lib/domain";
import {
  Form,
  Field,
  Check,
  CurrencyInput,
  QuantityStepper,
  Select,
  Switch,
} from "./ui/forms";
import type { Reading } from "./Scanner";

export function BudgetIndicator({
  sum,
  budget,
}: {
  sum: number;
  budget: number;
}) {
  const msg = warning(sum, budget);
  return (
    <div className={sum > budget ? "exceeded" : ""}>
      <small>
        {sum > budget ? "Excedente" : "Disponível"} ·{" "}
        {brl(Math.abs(budget - sum))} de {brl(budget)}
      </small>
      <progress aria-label="Orçamento utilizado" value={sum} max={budget} />
      {msg && <small role="status">{msg}</small>}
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
  i,
  edit,
  remove,
}: {
  i: ShoppingItem;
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
        <Art name={categories[i.category] ?? "bag"} />
        <span>
          {i.name}
          <Measure item={i} />
        </span>
        <strong>{brl(subtotal(i))}</strong>
      </button>
      <Confirm
        label={"Remover " + i.name}
        title={"Remover " + i.name + "?"}
        accept={remove}
      >
        <Trash2 size={18} />
      </Confirm>
    </motion.div>
  );
}
export function Summary({
  session: s,
  detail,
}: {
  detail?: boolean;
  session: ShoppingSession | null;
}) {
  const sum = total(s?.items ?? []),
    budget = s?.budget ?? null;
  return (
    <div aria-live="polite" className="balance">
      <span>{s?.store || "Feira em andamento"}</span>
      {detail && s && (
        <small className="when">
          <time dateTime={s.purchaseDate}>{dayLabel(s.purchaseDate)}</time>
          {s.startedAt &&
            " · Início às " +
              new Date(s.startedAt).toLocaleTimeString("pt-BR", {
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
  session: s,
  update,
  edit,
  scan,
  finish,
  configure,
}: {
  session: ShoppingSession;
  update: (s: ShoppingSession) => void;
  edit: (item?: ShoppingItem) => void;
  scan: () => void;
  finish: () => void;
  configure: () => void;
}) {
  const unitsCount =
    s.items.filter((i) => i.unit === "un").reduce((a, i) => a + i.qty, 0) /
    1000;
  return (
    <>
      <div className="checkout">
        <aside>
          <section className="summary between">
            <Art name="basket" />
            <Summary session={s} detail />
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
          {s.list && (
            <details className="shopping-list">
              <summary>
                <span>
                  {s.list.name}
                  <small>
                    {s.list.entries.filter((e) => e.done).length} de{" "}
                    {s.list.entries.length} adquiridos ·{" "}
                    {s.list.entries.filter((e) => !e.done).length} pendentes
                  </small>
                </span>
              </summary>
              {[...s.list.entries]
                .sort((a, b) => Number(a.done) - Number(b.done))
                .map((e) => (
                  <Check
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
                        ...s,
                        items: s.items.map((i) =>
                          i.link === e.id ? { ...i, link: null } : i,
                        ),
                        list: {
                          ...s.list!,
                          entries: s.list!.entries.map((row) =>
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
              {s.items.length} {s.items.length === 1 ? "produto" : "produtos"}
              {unitsCount > 0 && " · " + unitsCount + " un."}
            </small>
          </div>
          {!s.items.length && (
            <EmptyState
              art="empty"
              title="Seu carrinho está vazio"
              note="Escaneie a etiqueta ou adicione um produto à mão."
            />
          )}
          <AnimatePresence initial={false}>
            {s.items.map((i) => (
              <ProductRow
                key={i.id}
                i={i}
                edit={() => edit(i)}
                remove={() => update(change(s, i.id))}
              />
            ))}
          </AnimatePresence>
          <Button
            className="w-full mt-6"
            disabled={!s.items.length}
            onClick={finish}
          >
            Finalizar feira
          </Button>
        </section>
      </div>
    </>
  );
}
export function ItemForm({
  data,
  item: i,
  reading: r,
  commit,
}: {
  data: Data;
  item?: ShoppingItem;
  reading?: Reading;
  commit: (i: ShoppingItem, again: boolean) => Promise<void>;
}) {
  const [unit, setUnit] = useState<string>(
    i?.unit ?? r?.unit ?? (r ? "" : "un"),
  );
  const [name, setName] = useState(i?.name ?? r?.name ?? ""),
    [brand, setBrand] = useState(i?.brand ?? r?.brand ?? ""),
    [pack, setPack] = useState(i?.pack ?? r?.pack ?? "");
  const [confirmed, identify] = useState(i?.confirmed ?? false);
  const [offer, apply] = useState(i?.promo != null);
  const [price, setPrice] = useState(fmt(i?.price ?? r?.price)),
    [promo, setPromo] = useState(fmt(i?.promo ?? r?.promo)),
    [discount, setDiscount] = useState(fmt(i?.discount)),
    [minimum, setMinimum] = useState(i ? fmt(i.minimum, 3) : "");
  const initial =
    i && unit === i.unit ? fmt(i.qty, 3) : unit === "un" ? "1" : "";
  const [qty, setQty] = useState(initial),
    [category, setCategory] = useState(i?.category ?? r?.category ?? "");
  function preview() {
    try {
      const amount = decimal(qty, 3),
        threshold = offer ? decimal(minimum, 3) : 1000;
      if (
        !unit ||
        amount <= 0 ||
        !threshold ||
        (unit === "un" && (amount % 1000 || threshold % 1000))
      )
        return "—";
      const normal = decimal(price),
        deal = offer ? decimal(promo) : null;
      if (deal !== null && deal > normal) return "—";
      const result =
        gross({ qty: amount, price: normal, promo: deal, minimum: threshold }) -
        decimal(discount || "0");
      return Number.isSafeInteger(result) && result >= 0 ? brl(result) : "—";
    } catch {
      return "—";
    }
  }
  const estimated = preview();
  const product = {
    name: name.trim(),
    brand: brand.trim(),
    pack: pack.trim(),
    unit: unit as ShoppingItem["unit"],
  };
  const prior = confirmed ? prices(data, product)[0] : undefined;
  const condition = i?.condition ?? r?.condition ?? "";
  return (
    <Form
      footer={
        <div className="between subtotal" aria-live="polite">
          Subtotal{" "}
          <motion.strong
            key={estimated}
            initial={{ opacity: 0.5 }}
            animate={{ opacity: 1 }}
          >
            {estimated}
          </motion.strong>
        </div>
      }
      label={i ? "Salvar produto" : "Confirmar e adicionar"}
      validate={(form) => {
        const discountInput = form.querySelector<HTMLInputElement>(
            "input[name=discount]",
          )!,
          offerInput =
            form.querySelector<HTMLInputElement>("input[name=promo]");
        discountInput.setCustomValidity("");
        offerInput?.setCustomValidity("");
        if (
          !price ||
          !qty ||
          (!discount && !offer) ||
          form.querySelector("input:invalid")
        )
          return;
        const normal = decimal(price),
          sale = offer ? decimal(promo) : null;
        if (sale !== null && sale > normal) {
          offerInput?.setCustomValidity("A oferta supera o preço normal.");
          return;
        }
        const sum = gross({
          qty: decimal(qty, 3),
          price: normal,
          promo: sale,
          minimum: offer ? decimal(minimum, 3) : 1000,
        });
        if (decimal(discount || "0") > sum)
          discountInput.setCustomValidity("O desconto supera o subtotal.");
      }}
      action={async (get) => {
        const price = decimal(get("price"));
        const promo = offer ? decimal(get("promo")) : null;
        const minimum = offer ? decimal(get("minimum"), 3) : 1000;
        if (unit === "un" && minimum % 1000)
          throw Error("Mínimo em unidades inteiras.");
        await commit(
          {
            ...product,
            id: i?.id ?? crypto.randomUUID(),
            category: get("category"),
            qty: decimal(get("qty"), 3),
            price,
            promo,
            minimum,
            condition: offer ? get("condition") : "",
            confirmed: confirmed && !!brand.trim() && !!pack.trim(),
            discount: decimal(get("discount") || "0"),
            link: get("link") || null,
          },
          !!get("again"),
        );
      }}
    >
      {r && (
        <div
          className="notice"
          role={
            r.needsConfirmation || r.ambiguities.length ? "alert" : "status"
          }
        >
          <span>
            <strong>
              {r.ambiguities.length || r.needsConfirmation
                ? "Confira a etiqueta"
                : "Confira a leitura"}
            </strong>
            <br />
            {r.ambiguities.length > 0 && "Dúvida na leitura. "}
            {r.ambiguities.join(" ")} {!r.name && "Informe o produto."}{" "}
            {r.price === null && "Informe o preço."}{" "}
            {!r.unit && "Selecione a unidade."}{" "}
            {r.pricing && "Venda por " + r.pricing + "."}{" "}
            {r.promo !== null &&
              "Oferta de " +
                brl(r.promo) +
                ". Ative em informações adicionais."}{" "}
            {condition}
          </span>
        </div>
      )}
      <Field
        title="Produto"
        required
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          identify(false);
        }}
      />
      <div className="pair">
        <CurrencyInput
          onValueChange={setPrice}
          title="Preço normal (R$)"
          required
          inputMode="decimal"
          name="price"
          defaultValue={fmt(i?.price ?? r?.price)}
        />
        <Select
          title="Preço por"
          required
          value={unit}
          onChange={(e) => {
            setUnit(e.target.value);
            setQty(
              i && i.unit === e.target.value
                ? fmt(i.qty, 3)
                : e.target.value === "un"
                  ? "1"
                  : "",
            );
            identify(false);
          }}
        >
          {!unit && <option value="">Escolha</option>}
          {units.map((u) => (
            <option key={u}>{u}</option>
          ))}
        </Select>
      </div>
      <QuantityStepper
        key={unit}
        unit={unit}
        initial={initial}
        change={setQty}
      />
      <details className="extra">
        <summary>Informações adicionais</summary>
        <div className="stack">
          <CurrencyInput
            title="Desconto total (R$)"
            name="discount"
            defaultValue={fmt(i?.discount)}
            onValueChange={setDiscount}
          />
          {data.active?.list && (
            <Select
              title="Associar à lista"
              name="link"
              defaultValue={i?.link ?? ""}
            >
              <option value="">Sem vínculo</option>
              {data.active.list.entries
                .filter(
                  (e) =>
                    !data.active?.items.some(
                      (p) => p.link === e.id && p.id !== i?.id,
                    ),
                )
                .map((e) => (
                  <option value={e.id} key={e.id}>
                    {e.name}
                  </option>
                ))}
            </Select>
          )}
          <Switch
            title="Aplicar oferta se atingir o mínimo"
            checked={offer}
            onChange={(e) => {
              apply(e.target.checked);
              setPromo(fmt(i?.promo ?? r?.promo));
              setMinimum(i ? fmt(i.minimum, 3) : "");
            }}
          />
          {offer && (
            <>
              <div className="pair">
                <CurrencyInput
                  onValueChange={setPromo}
                  title="Oferta (R$)"
                  name="promo"
                  required
                  inputMode="decimal"
                  defaultValue={fmt(i?.promo ?? r?.promo)}
                />
                <Field
                  title={"Mínimo (" + unit + ")"}
                  name="minimum"
                  pattern={
                    unit === "un" ? "[0-9]{1,4}" : "[0-9]{1,4}([,.][0-9]{0,3})?"
                  }
                  onChange={(e) => setMinimum(e.target.value)}
                  required
                  inputMode="decimal"
                  defaultValue={i ? fmt(i.minimum, 3) : ""}
                />
              </div>
              <Field
                name="condition"
                title="Condições da oferta"
                defaultValue={condition}
              />
              <Check
                required
                title="Verifiquei as demais condições da oferta"
              />
            </>
          )}
          <RadioGroup value={category} select={setCategory} />
          <Field
            name="category"
            title="Categoria personalizada"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
          <div className="pair">
            <Field
              title="Marca"
              value={brand}
              onChange={(e) => {
                setBrand(e.target.value);
                identify(false);
              }}
            />
            <Field
              title="Embalagem"
              placeholder="Ex. 500 g"
              value={pack}
              onChange={(e) => {
                setPack(e.target.value);
                identify(false);
              }}
            />
          </div>
          {brand.trim() && pack.trim() && (
            <Check
              checked={confirmed}
              title="Confirmo a identidade para comparar preços"
              onChange={(e) => identify(e.target.checked)}
            />
          )}
          {prior && (
            <p>
              Último preço normal por {unit} · {brl(prior.price)} ·{" "}
              {prior.store} {dayLabel(prior.date)}
            </p>
          )}
        </div>
      </details>
      {r && (
        <>
          <Check required title="Conferi produto, preço, unidade e condições" />
          <Switch name="again" title="Escanear o próximo produto" />
        </>
      )}
    </Form>
  );
}
