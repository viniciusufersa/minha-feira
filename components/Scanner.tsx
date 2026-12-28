import { recognition } from "@/lib/domain";
import { Camera, Flashlight, ScanLine } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { scannerSession } from "./Settings";
import { Button } from "./ui/button";
import { EmptyState, InlineAlert, LoadingIndicator } from "./ui/feedback";
import { FilePicker, Input } from "./ui/forms";

export type Reading = ReturnType<typeof recognition.parse>;

function jpeg(source: CanvasImageSource, width: number, height: number) {
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1600 / Math.max(width, height));
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx || !width || !height) throw Error("Câmera ainda não está pronta.");
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  let data = "";
  for (const quality of [0.88, 0.82, 0.75]) {
    data = canvas.toDataURL("image/jpeg", quality).split(",")[1];
    if (data && data.length <= 1200000) break;
  }
  if (!data || data.length > 1950000)
    throw Error("Imagem grande demais. Aproxime a etiqueta.");
  return data;
}

async function photo(file: File) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 12000000
  )
    throw Error("Use JPEG, PNG ou WebP de até 12 MB.");
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });
  try {
    return jpeg(bitmap, bitmap.width, bitmap.height);
  } finally {
    bitmap.close();
  }
}

function ScannerViewport({
  video,
  camera,
  add,
  unavailable,
}: {
  video: React.RefObject<HTMLVideoElement | null>;
  camera: boolean;
  add: () => void;
  unavailable: boolean;
}) {
  return (
    <div className="viewport">
      <video
        ref={video}
        autoPlay
        muted
        playsInline
        className={camera ? "" : "hidden"}
      />
      {camera ? (
        <>
          <div className="frame" aria-hidden />
          <Button aria-label="Fotografar" className="shutter" onClick={add}>
            <Camera />
          </Button>
        </>
      ) : (
        <EmptyState
          art={unavailable ? "unavailable" : "camera"}
          title={unavailable ? "Câmera indisponível" : "Abrindo a câmera…"}
          note={unavailable ? "Escolha uma foto ou registre à mão." : undefined}
        />
      )}
    </div>
  );
}

export function Scanner({
  offline,
  onRead,
  manual,
}: {
  offline: boolean;
  onRead: (r: Reading) => void;
  manual: () => void;
}) {
  const [torch, setTorch] = useState<boolean | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [message, notify] = useState("");
  const [busy, setBusy] = useState(false);
  const [camera, setCamera] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [unlock, setUnlock] = useState(false);
  const [code, setCode] = useState("");
  const status = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (busy || message) status.current?.scrollIntoView({ block: "nearest" });
  }, [busy, message]);
  const pending = useRef<AbortController | null>(null);
  useEffect(() => {
    let stream: MediaStream | undefined,
      ended = false;
    function stop() {
      stream?.getTracks().forEach((t) => t.stop());
    }
    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
        });
        if (ended) {
          stop();
          return;
        }
        video.current!.srcObject = stream;
        setCamera(true);
        const capabilities = stream.getVideoTracks()[0]?.getCapabilities?.() as
          (MediaTrackCapabilities & { torch?: boolean }) | undefined;
        if (capabilities?.torch) setTorch(false);
      } catch {
        setUnavailable(true);
      }
    }
    void start();
    return () => {
      ended = true;
      pending.current?.abort();
      stop();
    };
  }, []);
  async function add(file?: File) {
    try {
      const videoElement = video.current!;
      const data = file
        ? await photo(file)
        : jpeg(videoElement, videoElement.videoWidth, videoElement.videoHeight);
      setPhotos((prev) => [...prev, data].slice(0, 2));
      notify("");
    } catch (e) {
      notify(
        e instanceof Error && !(e instanceof DOMException)
          ? e.message
          : "Não foi possível abrir a foto. Escolha outro arquivo.",
      );
    }
  }

  async function scan() {
    if (pending.current || busy) return;
    if (!navigator.onLine)
      return notify(
        "Sem conexão. Adicione à mão ou tente de novo quando voltar.",
      );
    pending.current = new AbortController();
    const timer = setTimeout(() => pending.current?.abort(), 32000);
    setBusy(true);
    notify("");
    try {
      if (unlock) {
        if (!code.trim()) return notify("Informe o código privado do scanner.");
        try {
          await scannerSession(code.trim());
          setUnlock(false);
          setCode("");
        } catch {
          return notify("Confira o código e a conexão ou adicione à mão.");
        }
      }
      if (pending.current.signal.aborted) return;
      const response = await fetch("/api/scan", {
        method: "POST",
        signal: pending.current.signal,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(photos),
      });
      const data = await response.json();
      if (pending.current.signal.aborted) return;
      if (!response.ok) {
        if (response.status === 401) setUnlock(true);
        notify(data.error || "Aproxime a etiqueta e tente novamente.");
        return;
      }
      onRead(recognition.parse(data));
    } catch {
      notify("Falha de conexão ou resposta inválida. Tente de novo.");
    } finally {
      clearTimeout(timer);
      pending.current = null;
      setBusy(false);
    }
  }
  return (
    <div className="scanner stack">
      {busy && (
        <div ref={status}>
          <LoadingIndicator />
        </div>
      )}
      <div className="stack" hidden={busy}>
        {offline ? (
          <InlineAlert>
            Sem conexão. Registre à mão ou aguarde a rede para ler as fotos.
          </InlineAlert>
        ) : (
          <p>
            {photos.length === 0
              ? "Enquadre o produto e a etiqueta."
              : photos.length === 1
                ? "Inclua a etiqueta separada se precisar."
                : "Confira as duas fotos antes de enviar."}
          </p>
        )}
        <div className="lens" hidden={photos.length === 2}>
          {torch !== null && (
            <Button
              className="torch"
              aria-label="Iluminação"
              aria-pressed={torch}
              onClick={async () => {
                try {
                  const track = (
                    video.current?.srcObject as MediaStream
                  ).getVideoTracks()[0];
                  await track.applyConstraints({
                    advanced: [{ torch: !torch } as MediaTrackConstraintSet],
                  });
                  setTorch(!torch);
                } catch {
                  notify(
                    "A câmera não conseguiu ajustar a luz. Tente outro ângulo.",
                  );
                }
              }}
            >
              <Flashlight />
            </Button>
          )}
          <ScannerViewport
            camera={camera}
            video={video}
            add={() => add()}
            unavailable={unavailable}
          />
        </div>
        {photos.map((p, i) => (
          <button
            className="photo between"
            key={i}
            onClick={() => setPhotos(photos.filter((_, j) => i !== j))}
          >
            <span
              className="thumb"
              style={{
                backgroundImage: "url(data:image/jpeg;base64," + p + ")",
              }}
            />
            Remover foto {i + 1}
          </button>
        ))}
        {photos.length < 2 && (
          <FilePicker
            title={photos.length ? "Adicionar segunda foto" : "Escolher foto"}
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void add(file);
              e.target.value = "";
            }}
          />
        )}
        {message && (
          <div ref={status}>
            <InlineAlert>{message}</InlineAlert>
          </div>
        )}
        {unlock && (
          <Input
            title="Código privado do scanner"
            type="password"
            autoComplete="off"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
        )}
        {photos.length > 0 && (
          <>
            <small>
              As fotos serão enviadas ao Gemini. O app não guarda as imagens.
            </small>
            <Button
              disabled={offline}
              onClick={() => {
                void scan();
              }}
            >
              <ScanLine />
              Ler com Gemini
            </Button>
          </>
        )}
        <Button variant="ghost" onClick={manual}>
          Adicionar à mão
        </Button>
      </div>
    </div>
  );
}
