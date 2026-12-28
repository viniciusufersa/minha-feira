import { allowed } from "@/lib/access";
import { recognize, scanError } from "@/lib/gemini";
import { limits, reserve } from "@/lib/quota";
import sharp from "sharp";
import { z } from "zod";

const MAX_BODY = 4_000_000;
const images = z.array(z.string().max(1_950_000).base64()).min(1).max(2);

async function decode(base64: string) {
  const bytes = Buffer.from(base64, "base64");
  if (
    bytes.length < 4 ||
    bytes.toString("base64") !== base64 ||
    bytes.readUInt16BE(bytes.length - 2) !== 0xffd9 ||
    bytes.readUInt16BE(0) !== 0xffd8
  )
    throw Error("JPEG");
  const input = sharp(bytes, {
    limitInputPixels: 4_000_000,
    failOn: "warning",
  });
  if ((await input.metadata()).format !== "jpeg") throw Error("JPEG");
  return {
    inlineData: {
      mimeType: "image/jpeg",
      data: (
        await input
          .rotate()
          .resize({
            width: 1600,
            height: 1600,
            fit: "inside",
            withoutEnlargement: true,
          })
          .jpeg({ quality: 88 })
          .toBuffer()
      ).toString("base64"),
    },
  };
}

async function readImages(req: Request, size: number) {
  try {
    const reader = req.body?.getReader();
    if (!reader) throw Error("body");
    const chunks: Uint8Array[] = [];
    let length = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.length;
      if (length > MAX_BODY) {
        await reader.cancel();
        return scanError(413, "Imagem grande demais.");
      }
      chunks.push(value);
    }
    if (length !== size)
      return scanError(400, "Envio incompleto. Tente novamente.");
    return images.parse(JSON.parse(Buffer.concat(chunks).toString()));
  } catch {
    return scanError(400, "Envie uma ou duas fotos JPEG válidas.");
  }
}

export async function POST(req: Request) {
  const token = process.env.SCAN_TOKEN,
    key = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite";
  if (
    !token ||
    token.length < 32 ||
    /\s/.test(token) ||
    !key?.trim() ||
    /\s/.test(key) ||
    key === token ||
    !/^gemini-\d+\.\d+-flash(-lite)?$/.test(model)
  )
    return scanError(
      503,
      "Scanner não configurado no servidor. Use a entrada manual.",
    );
  if (!allowed(req, token))
    return scanError(
      401,
      "Informe o código privado do scanner para continuar.",
    );
  if (req.headers.get("content-type") !== "application/json")
    return scanError(415, "Use JSON.");
  const size = Number(req.headers.get("content-length"));
  if (!Number.isSafeInteger(size) || size <= 0 || size > MAX_BODY)
    return scanError(413, "Tamanho inválido.");
  if (limits().some((n) => !Number.isSafeInteger(n) || n <= 0))
    return scanError(429, "Limite de leituras atingido. Tente mais tarde.");
  const input = await readImages(req, size);
  if (input instanceof Response) return input;
  const local =
    process.env.SCAN_LOCAL_ONLY === "1" &&
    !process.env.VERCEL &&
    !process.env.AWS_LAMBDA_FUNCTION_NAME &&
    ["localhost", "127.0.0.1", "[::1]"].includes(new URL(req.url).hostname);
  let release;
  try {
    release = await reserve(Buffer.from(JSON.stringify(input)), token, local);
    if (!release)
      return scanError(
        429,
        "Leitura repetida ou limite atingido. Aguarde ou adicione à mão.",
      );
  } catch {
    return scanError(503, "Controle de leituras indisponível. Adicione à mão.");
  }
  try {
    let parts;
    try {
      parts = await Promise.all(input.map(decode));
    } catch {
      return scanError(400, "Envie uma ou duas fotos JPEG válidas.");
    }
    return await recognize(parts, model, key);
  } finally {
    await release();
  }
}
