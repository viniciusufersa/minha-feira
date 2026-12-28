import {
  brl,
  dayLabel,
  decimal,
  fmt,
  gross,
  prices,
  units,
  type Data,
  type ShoppingItem,
} from "@/lib/domain";
import { motion } from "motion/react";
import { useState } from "react";
import type { Reading } from "./Scanner";
import { RadioGroup } from "./ui/feedback";
import {
  Checkbox,
  CurrencyInput,
  Form,
  Input,
  QuantityStepper,
  Select,
  Switch,
} from "./ui/forms";

export function ItemForm({
  data,
  item,
  reading,
  commit,
}: {
  data: Data;
  item?: ShoppingItem;
  reading?: Reading;
  commit: (item: ShoppingItem, again: boolean) => Promise<void>;
}) {
  const [unit, setUnit] = useState<string>(
    item?.unit ?? reading?.unit ?? (reading ? "" : "un"),
  );
  const [name, setName] = useState(item?.name ?? reading?.name ?? "");
  const [brand, setBrand] = useState(item?.brand ?? reading?.brand ?? "");
  const [pack, setPack] = useState(item?.pack ?? reading?.pack ?? "");
  const [confirmed, setConfirmed] = useState(item?.confirmed ?? false);
  const [offer, setOffer] = useState(item?.promo != null);
  const [price, setPrice] = useState(fmt(item?.price ?? reading?.price));
  const [promo, setPromo] = useState(fmt(item?.promo ?? reading?.promo));
  const [discount, setDiscount] = useState(fmt(item?.discount));
  const [minimum, setMinimum] = useState(item ? fmt(item.minimum, 3) : "");
  const initial =
    item && unit === item.unit ? fmt(item.qty, 3) : unit === "un" ? "1" : "";
  const [qty, setQty] = useState(initial);
  const [category, setCategory] = useState(
    item?.category ?? reading?.category ?? "",
  );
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
  const condition = item?.condition ?? reading?.condition ?? "";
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
      label={item ? "Salvar produto" : "Confirmar e adicionar"}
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
            id: item?.id ?? crypto.randomUUID(),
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
      {reading && (
        <div
          className="notice"
          role={
            reading.needsConfirmation || reading.ambiguities.length
              ? "alert"
              : "status"
          }
        >
          <span>
            <strong>
              {reading.ambiguities.length || reading.needsConfirmation
                ? "Confira a etiqueta"
                : "Confira a leitura"}
            </strong>
            <br />
            {reading.ambiguities.length > 0 && "Dúvida na leitura. "}
            {reading.ambiguities.join(" ")}{" "}
            {!reading.name && "Informe o produto."}{" "}
            {reading.price === null && "Informe o preço."}{" "}
            {!reading.unit && "Selecione a unidade."}{" "}
            {reading.pricing && "Venda por " + reading.pricing + "."}{" "}
            {reading.promo !== null &&
              "Oferta de " +
                brl(reading.promo) +
                ". Ative em informações adicionais."}{" "}
            {condition}
          </span>
        </div>
      )}
      <Input
        title="Produto"
        required
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          setConfirmed(false);
        }}
      />
      <div className="pair">
        <CurrencyInput
          onValueChange={setPrice}
          title="Preço normal (R$)"
          required
          name="price"
          defaultValue={fmt(item?.price ?? reading?.price)}
        />
        <Select
          title="Preço por"
          required
          value={unit}
          onChange={(e) => {
            setUnit(e.target.value);
            setQty(
              item && item.unit === e.target.value
                ? fmt(item.qty, 3)
                : e.target.value === "un"
                  ? "1"
                  : "",
            );
            setConfirmed(false);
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
            defaultValue={fmt(item?.discount)}
            onValueChange={setDiscount}
          />
          {data.active?.list && (
            <Select
              title="Associar à lista"
              name="link"
              defaultValue={item?.link ?? ""}
            >
              <option value="">Sem vínculo</option>
              {data.active.list.entries
                .filter(
                  (e) =>
                    !data.active?.items.some(
                      (p) => p.link === e.id && p.id !== item?.id,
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
              setOffer(e.target.checked);
              setPromo(fmt(item?.promo ?? reading?.promo));
              setMinimum(item ? fmt(item.minimum, 3) : "");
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
                  defaultValue={fmt(item?.promo ?? reading?.promo)}
                />
                <Input
                  title={"Mínimo (" + unit + ")"}
                  name="minimum"
                  pattern={
                    unit === "un" ? "[0-9]{1,4}" : "[0-9]{1,4}([,.][0-9]{0,3})?"
                  }
                  onChange={(e) => setMinimum(e.target.value)}
                  required
                  inputMode="decimal"
                  defaultValue={item ? fmt(item.minimum, 3) : ""}
                />
              </div>
              <Input
                name="condition"
                title="Condições da oferta"
                defaultValue={condition}
              />
              <Checkbox
                required
                title="Verifiquei as demais condições da oferta"
              />
            </>
          )}
          <RadioGroup value={category} select={setCategory} />
          <Input
            name="category"
            title="Categoria personalizada"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
          <div className="pair">
            <Input
              title="Marca"
              value={brand}
              onChange={(e) => {
                setBrand(e.target.value);
                setConfirmed(false);
              }}
            />
            <Input
              title="Embalagem"
              placeholder="Ex. 500 g"
              value={pack}
              onChange={(e) => {
                setPack(e.target.value);
                setConfirmed(false);
              }}
            />
          </div>
          {brand.trim() && pack.trim() && (
            <Checkbox
              checked={confirmed}
              title="Confirmo a identidade para comparar preços"
              onChange={(e) => setConfirmed(e.target.checked)}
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
      {reading && (
        <>
          <Checkbox
            required
            title="Conferi produto, preço, unidade e condições"
          />
          <Switch name="again" title="Escanear o próximo produto" />
        </>
      )}
    </Form>
  );
}
