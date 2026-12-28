import { ChevronDown, Minus, Plus, Search, Upload } from "lucide-react";
import { useId, useState } from "react";

import { decimal, fmt, maxMoneyCents, maxQuantity } from "@/lib/domain";
import { Button } from "./button";
import { IconButton, InlineAlert } from "./feedback";

type InputProps = React.ComponentProps<"input">;

function validatePositiveAmounts(form: HTMLFormElement) {
  for (const input of form.querySelectorAll<HTMLInputElement>(
    "input[name=qty],input[name=minimum],input[name=budget]",
  )) {
    input.setCustomValidity(
      input.value && /^0+([,.]0*)?$/.test(input.value)
        ? "Use um valor maior que zero."
        : "",
    );
  }
}

export function Form({
  children,
  action,
  label,
  validate,
  footer,
}: {
  children: React.ReactNode;
  action: (get: (k: string) => string) => Promise<void>;
  label: string;
  footer?: React.ReactNode;
  validate?: (form: HTMLFormElement) => void;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        validatePositiveAmounts(form);
        validate?.(form);
        if (!form.checkValidity()) {
          const field = form.querySelector<HTMLElement>(":invalid");
          const details = field?.closest("details");
          if (details) details.open = true;
          field?.focus();
          return;
        }
        setBusy(true);
        setError("");
        const data = new FormData(form);
        try {
          await action((k) => String(data.get(k) ?? "").trim());
        } catch (error) {
          setError(
            error instanceof Error &&
              error.constructor === Error &&
              !error.message.includes("IDB")
              ? error.message
              : "Não foi possível salvar. Verifique os dados e tente novamente.",
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      {children}
      {error && <InlineAlert>{error}</InlineAlert>}
      <div className={footer ? "pinned" : "form-action"}>
        {footer}
        <Button disabled={busy} type="submit">
          {busy ? "Salvando…" : label}
        </Button>
      </div>
    </form>
  );
}

export function Input({
  title,
  type,
  children,
  afterInput,
  id: inputId,
  ...props
}: InputProps & { afterInput?: React.ReactNode }) {
  const [error, setError] = useState("");
  const id = useId();
  return (
    <div className="field">
      {title && (
        <label htmlFor={inputId ?? id}>{title.replace(" (R$)", "")}</label>
      )}
      <span className="control">
        {children}
        <input
          id={inputId ?? id}
          aria-label={title}
          type={type}
          aria-invalid={!!error}
          aria-describedby={error ? id + "-error" : undefined}
          maxLength={160}
          pattern={props.required && !props.inputMode ? ".*\\S.*" : undefined}
          {...props}
          onInvalid={(e) => {
            e.preventDefault();
            setError(
              e.currentTarget.validity.customError
                ? e.currentTarget.validationMessage
                : !e.currentTarget.value
                  ? "Preencha este campo."
                  : props.inputMode === "decimal" ||
                      props.inputMode === "numeric"
                    ? "Confira o valor e as casas decimais."
                    : "Confira este campo.",
            );
          }}
          onInput={(e) => {
            e.currentTarget.setCustomValidity("");
            setError("");
          }}
        />
        {afterInput}
      </span>
      {error && (
        <span role="alert" id={id + "-error"}>
          {error}
        </span>
      )}
    </div>
  );
}

function digitsOnly(text: string) {
  return text.replace(/\D/g, "");
}

function pastedMoney(text: string) {
  const trimmed = text.trim();
  if (/^\d+$/.test(trimmed)) return trimmed;
  const amount = trimmed.replace(/^R\$\s*/, "");
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(amount)) return null;
  const [whole, cents = ""] = amount.replace(/\./g, "").split(",");
  return whole + cents.padEnd(2, "0");
}

export function CurrencyInput({
  onValueChange,
  ...props
}: InputProps & { onValueChange?: (v: string) => void }) {
  const [value, setValue] = useState(String(props.defaultValue ?? ""));
  function update(
    input: HTMLInputElement,
    digits: string,
    right: number,
    beforeComma = false,
  ) {
    const cents = Number(digits);
    const next = cents > maxMoneyCents ? value : digits ? fmt(cents) : "";
    // Measure from the right so the generated comma and leading zeros do not move the edit.
    let caret = next.length;
    while (caret > 0 && right > 0) {
      caret--;
      if (next[caret] !== ",") right--;
    }
    if (beforeComma && next[caret - 1] === ",") caret--;
    input.value = next;
    input.setSelectionRange(caret, caret);
    setValue(next);
    onValueChange?.(next);
  }
  return (
    <Input
      {...props}
      defaultValue={undefined}
      value={value}
      placeholder="0,00"
      inputMode="numeric"
      pattern="[0-9]{1,7},[0-9]{2}"
      onChange={(event) => {
        const input = event.currentTarget;
        const raw = input.value;
        let digits = digitsOnly(raw);
        const edit = (event.nativeEvent as InputEvent).inputType;
        const deleting = edit?.startsWith("delete");
        let right = digitsOnly(
          raw.slice(input.selectionStart ?? raw.length),
        ).length;
        // If only the comma was deleted, remove the adjacent digit instead.
        const removedComma =
          deleting &&
          raw.length === value.length - 1 &&
          digits === digitsOnly(value);
        if (removedComma) {
          const index =
            digits.length - right - (edit === "deleteContentBackward" ? 1 : 0);
          digits = digits.slice(0, index) + digits.slice(index + 1);
          if (edit !== "deleteContentBackward") right--;
        }
        update(
          input,
          deleting && Number(digits) === 0 ? "" : digits,
          right,
          removedComma && edit === "deleteContentBackward",
        );
      }}
      onPaste={(event) => {
        event.preventDefault();
        const input = event.currentTarget;
        const paste = pastedMoney(event.clipboardData.getData("text"));
        if (paste === null) return;
        const left = digitsOnly(
          value.slice(0, input.selectionStart ?? value.length),
        );
        const right = digitsOnly(
          value.slice(input.selectionEnd ?? value.length),
        );
        update(input, left + paste + right, right.length);
      }}
    >
      <span>R$</span>
    </Input>
  );
}

export function SearchField({
  value,
  change,
}: {
  value: string;
  change: (s: string) => void;
}) {
  return (
    <Input
      aria-label="Mercado ou produto"
      placeholder="Mercado ou produto"
      type="search"
      value={value}
      onChange={(e) => change(e.target.value)}
    >
      <Search size={19} />
    </Input>
  );
}

export function Select({
  title,
  children,
  ...props
}: React.ComponentProps<"select">) {
  const [error, setError] = useState(false);
  return (
    <label className="field">
      {title}
      <span className="control">
        <select
          aria-label={title}
          {...props}
          onInvalid={(e) => {
            e.preventDefault();
            setError(true);
          }}
          onInput={() => setError(false)}
        >
          {children}
        </select>
        <ChevronDown aria-hidden size={18} />
      </span>
      {error && <span role="alert">Escolha uma opção.</span>}
    </label>
  );
}

export function Checkbox({ title, ...props }: InputProps) {
  const [error, setError] = useState(false);
  return (
    <div>
      <label className="check">
        <input
          type="checkbox"
          {...props}
          onInvalid={(e) => {
            e.preventDefault();
            setError(true);
          }}
          onInput={() => setError(false)}
        />
        <span>{title}</span>
      </label>
      {error && <span role="alert">Confirme para continuar.</span>}
    </div>
  );
}

export function Switch(props: InputProps) {
  return <Checkbox {...props} role="switch" />;
}

export function FilePicker({ title, ...props }: InputProps) {
  return (
    <label className="file">
      <Upload size={18} />
      {title}
      <input type="file" {...props} />
    </label>
  );
}

export function QuantityStepper({
  unit = "",
  initial = "1",
  change,
}: {
  unit?: string;
  initial?: string;
  change?: (nextValue: string) => void;
}) {
  const [value, setQuantity] = useState(initial);
  const step =
    unit === "kg" || unit === "L" ? 100 : unit === "g" ? 10000 : 1000;
  function update(nextValue: string) {
    setQuantity(nextValue);
    change?.(nextValue);
  }

  function shift(sign: number) {
    const current = /^\d{1,4}(,\d{0,3})?$/.test(value) ? decimal(value, 3) : 0;
    const next = current + sign * step;
    if (next > 0 && next <= maxQuantity) update(fmt(next, 3));
  }

  const title = unit ? "Quantidade (" + unit + ")" : "Quantidade";
  return (
    <div className="step">
      <Input
        title={title}
        name="qty"
        inputMode="decimal"
        required
        pattern={unit === "un" ? "[0-9]{1,4}" : "[0-9]{1,4}(,[0-9]{0,3})?"}
        value={value}
        onChange={(e) => update(e.target.value.replace(".", ","))}
        afterInput={
          <IconButton title="Aumentar quantidade" onClick={() => shift(1)}>
            <Plus size={18} strokeWidth={1.7} />
          </IconButton>
        }
      >
        <IconButton title="Diminuir quantidade" onClick={() => shift(-1)}>
          <Minus size={18} strokeWidth={1.7} />
        </IconButton>
      </Input>
    </div>
  );
}

export function Payment() {
  const [method, setMethod] = useState("");
  return (
    <fieldset className="payment">
      <legend>Forma de pagamento</legend>
      <div>
        {["Pix", "Crédito", "Débito", "Dinheiro"].map((m) => (
          <Button
            key={m}
            variant="outline"
            aria-pressed={m === method}
            onClick={() => setMethod(method === m ? "" : m)}
          >
            {m}
          </Button>
        ))}
      </div>
      <Input
        aria-label="Forma de pagamento"
        name="payment"
        placeholder="Outra forma ou combinação"
        value={method}
        onChange={(e) => setMethod(e.target.value)}
      />
    </fieldset>
  );
}
