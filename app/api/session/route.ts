import { bearer, lifetime, sameOrigin, ticket } from "@/lib/access";

function session(req: Request, value: string) {
  const secure =
    new URL(req.url).protocol === "https:" || process.env.VERCEL
      ? "Secure; "
      : "";
  return new Response(null, {
    status: 204,
    headers: {
      "Cache-Control": "no-store",
      "Set-Cookie":
        "feira_scan=" +
        value +
        "; Path=/api/scan; HttpOnly; SameSite=Strict; " +
        secure +
        "Max-Age=" +
        (value ? lifetime : 0),
    },
  });
}

export function POST(req: Request) {
  const token = process.env.SCAN_TOKEN;
  if (
    !sameOrigin(req) ||
    !token ||
    token.length < 32 ||
    token === process.env.GEMINI_API_KEY ||
    !bearer(req, token)
  )
    return new Response(null, {
      status: 401,
      headers: { "Cache-Control": "no-store" },
    });
  return session(req, ticket(token, Date.now() + lifetime * 1000));
}

export function DELETE(req: Request) {
  if (!sameOrigin(req)) return new Response(null, { status: 403 });
  return session(req, "");
}
