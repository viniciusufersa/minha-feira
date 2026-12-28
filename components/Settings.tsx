import { importData, type Data } from "@/lib/domain";
import { useEffect, useState } from "react";
import { Button } from "./ui/button";
import { Confirm, InlineAlert } from "./ui/feedback";
import { FilePicker, Form, Input } from "./ui/forms";

export async function scannerSession(code?: string) {
  try {
    const response = await fetch("/api/session", {
      method: code ? "POST" : "DELETE",
      headers: code ? { Authorization: "Bearer " + code } : {},
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    });
    if (response.status === 401)
      throw Error("Confira o código privado do scanner.");
    if (!response.ok) throw Error("Sessão indisponível.");
  } catch (e) {
    throw Error(
      e instanceof Error && e.message.startsWith("Confira")
        ? e.message
        : "Não foi possível atualizar a sessão. Confira a conexão.",
    );
  }
}

export function Settings({
  data,
  commit,
}: {
  data: Data;
  commit: (d: Data) => Promise<void>;
}) {
  const [restore, setRestore] = useState<Data>();
  const [error, report] = useState("");
  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(data)], { type: "application/json" }),
    );
    a.download = "feira-" + Date.now() + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }
  return (
    <div className="settings stack">
      <Form
        label="Salvar preferências"
        action={async (get) => {
          if (get("token")) await scannerSession(get("token"));
          await commit({
            ...data,
            preferences: { defaultStore: get("store") },
          });
        }}
      >
        <h3>Preferências de compra</h3>
        <Input
          title="Mercado habitual"
          name="store"
          defaultValue={data.preferences.defaultStore}
        />
        <h3>Reconhecimento visual</h3>
        <Input
          title="Código privado do scanner"
          type="password"
          name="token"
          autoComplete="off"
          placeholder="Inserir ou trocar código"
        />
        <small>
          A sessão dura até 8 horas neste navegador. Deixe em branco para
          mantê-la.
        </small>
        <Button
          variant="ghost"
          onClick={async () => {
            try {
              await scannerSession();
              report("Código esquecido.");
            } catch {
              report(
                "Não foi possível encerrar a sessão. Verifique a conexão.",
              );
            }
          }}
        >
          Esquecer código do scanner
        </Button>
      </Form>
      <h3>Armazenamento e backup</h3>
      <p>
        Limpar o navegador pode apagar suas compras. Guarde o backup em local
        privado.
      </p>
      <Button variant="outline" onClick={download}>
        Exportar backup
      </Button>
      <FilePicker
        title="Importar backup JSON"
        accept=".json"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          setRestore(undefined);
          report("");
          if (!file) return;
          try {
            if (file.size > 20000000) throw Error();
            setRestore(importData(JSON.parse(await file.text())));
          } catch {
            report("Backup inválido, incompatível ou maior que 20 MB.");
          }
        }}
      />
      {error && (
        <InlineAlert info={error === "Código esquecido."}>{error}</InlineAlert>
      )}
      {restore && (
        <>
          <p>
            {restore.history.length} compras, {restore.lists.length} listas e{" "}
            {restore.active ? 1 : 0} feira ativa. A restauração substitui todos
            os dados locais.
          </p>
          <Confirm
            label="Substituir dados"
            title="Substituir os dados atuais pelo backup?"
            accept={async () => {
              try {
                await commit(restore);
              } catch {
                report("Falha ao restaurar. Revise os dados locais.");
              }
            }}
          >
            Substituir dados
          </Confirm>
        </>
      )}
      <h3>Informações do aplicativo</h3>
      <small>Minha Feira · v1.0.1 · Dados neste dispositivo</small>
    </div>
  );
}

export function Updates() {
  const [worker, setWorker] = useState<ServiceWorker>();
  const [message, report] = useState("");
  useEffect(() => {
    try {
      sessionStorage.removeItem("scanner");
    } catch {
      console.warn(
        "Armazenamento da aba indisponível para limpar a sessão anterior.",
      );
    }
    if (
      process.env.NODE_ENV !== "production" ||
      !("serviceWorker" in navigator)
    )
      return;
    navigator.serviceWorker
      .register("/sw.js")
      .then((registration) => {
        if (registration.waiting) setWorker(registration.waiting);
        registration.onupdatefound = () => {
          const installingWorker = registration.installing;
          if (installingWorker)
            installingWorker.onstatechange = () => {
              if (
                installingWorker.state === "installed" &&
                navigator.serviceWorker.controller
              )
                setWorker(installingWorker);
            };
        };
      })
      .catch(() => report("Cache offline indisponível."));
  }, []);
  if (message) return <InlineAlert>{message}</InlineAlert>;
  return worker ? (
    <Button
      onClick={() => {
        navigator.serviceWorker.addEventListener(
          "controllerchange",
          () => location.reload(),
          { once: true },
        );
        worker.postMessage({ type: "SKIP_WAITING" });
      }}
    >
      Atualizar aplicativo
    </Button>
  ) : null;
}
