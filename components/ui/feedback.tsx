import { Check, CircleAlert, X } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { Button } from "./button";

export function IconButton({
  title,
  ...props
}: React.ComponentProps<"button">) {
  return <Button variant="ghost" aria-label={title} title={title} {...props} />;
}

type DialogProps = {
  title: string;
  close: () => void;
  children: React.ReactNode;
  full?: boolean;
};

export function Dialog({ title, close, children, full }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialogElement = ref.current!,
      viewport = window.visualViewport;
    function adjust() {
      if (viewport) {
        dialogElement.style.setProperty("--available", viewport.height + "px");
        dialogElement.style.setProperty("--top", viewport.offsetTop + "px");
        if (dialogElement.contains(document.activeElement))
          document.activeElement?.scrollIntoView({ block: "nearest" });
      }
    }
    dialogElement.showModal();
    adjust();
    viewport?.addEventListener("resize", adjust);
    viewport?.addEventListener("scroll", adjust);
    return () => {
      viewport?.removeEventListener("resize", adjust);
      viewport?.removeEventListener("scroll", adjust);
      dialogElement.close();
    };
  }, []);
  return (
    <motion.dialog
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 14 }}
      transition={{ duration: 0.14 }}
      ref={ref}
      className={full ? "full" : ""}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="between sheet-head">
        <h2>{title}</h2>
        <IconButton title="Fechar" onClick={close}>
          <X />
        </IconButton>
      </div>
      <div className="sheet-body">{children}</div>
    </motion.dialog>
  );
}

export const BottomSheet = Dialog;

export function Confirm({
  label,
  title,
  children,
  accept,
}: {
  label: string;
  title: string;
  children: React.ReactNode;
  accept: () => void;
}) {
  const [open, set] = useState(false);
  const inline = typeof children === "string";
  const actions = (
    <div className="pair">
      <Button variant="outline" onClick={() => set(false)}>
        Cancelar
      </Button>
      <Button
        variant="destructive"
        onClick={() => {
          set(false);
          accept();
        }}
      >
        Confirmar
      </Button>
    </div>
  );
  if (open && inline)
    return (
      <div role="group" aria-label={title} className="stack">
        <InlineAlert>{title}</InlineAlert>
        {actions}
      </div>
    );
  return (
    <>
      <Button
        aria-label={label}
        variant={inline ? "destructive" : "ghost"}
        onClick={() => set(true)}
      >
        {children}
      </Button>
      {open && (
        <Dialog title={title} close={() => set(false)}>
          {actions}
        </Dialog>
      )}
    </>
  );
}

export function Art({ name }: { name: string }) {
  return (
    <span
      aria-hidden
      className="art"
      style={{ backgroundImage: "url(/" + name + ".png)" }}
    />
  );
}

export function EmptyState({
  art,
  title,
  note,
  children,
}: {
  art: string;
  title: string;
  note?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="empty">
      <Art name={art} />
      <h3>{title}</h3>
      {note && <p>{note}</p>}
      {children}
    </div>
  );
}

export function InlineAlert({
  children,
  info = false,
}: {
  children: React.ReactNode;
  info?: boolean;
}) {
  return (
    <div className="notice" role={info ? "status" : "alert"}>
      <CircleAlert size={18} />
      <span>{children}</span>
    </div>
  );
}

export function Toast({ text }: { text: string }) {
  const [visible, set] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => set(false), 1900);
    return () => clearTimeout(t);
  }, []);
  return visible ? (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="toast"
      role="status"
    >
      <Check size={18} />
      {text}
    </motion.div>
  ) : null;
}

export function Skeleton() {
  return (
    <main aria-busy="true" aria-label="Abrindo a feira" className="skeleton">
      <span />
      <span />
      <span />
    </main>
  );
}

export function LoadingIndicator() {
  return (
    <div role="status" className="processing">
      <Art name="apple" />
      <Art name="empty" />
      Lendo a etiqueta…
    </div>
  );
}

export const categories: Record<string, string> = {
  Hortifruti: "carrot",
  Padaria: "bread",
  Laticínios: "milk",
  Mercearia: "bag",
  Pescados: "fish",
  Limpeza: "clean",
};

function CategoryChip({ name }: { name: string }) {
  return (
    <>
      <Art name={categories[name] ?? "bag"} />
      {name}
    </>
  );
}

export function RadioGroup({
  value,
  select,
}: {
  value: string;
  select: (v: string) => void;
}) {
  return (
    <fieldset className="chips">
      <legend>Categoria</legend>
      {Object.keys(categories).map((name) => (
        <label key={name}>
          <input
            type="radio"
            name="preset"
            value={name}
            checked={value === name}
            onChange={() => select(name)}
          />
          <CategoryChip name={name} />
        </label>
      ))}
    </fieldset>
  );
}
