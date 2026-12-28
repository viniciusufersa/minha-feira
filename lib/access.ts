import { createHmac, timingSafeEqual } from "node:crypto";

export const lifetime = 8 * 3600;

export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin"),
    url = new URL(req.url);
  const host = req.headers.get("host") ?? url.host;
  const protocol = process.env.VERCEL ? "https:" : url.protocol;
  return (
    (origin === null || origin === protocol + "//" + host) &&
    ["same-origin", "none", null].includes(req.headers.get("sec-fetch-site"))
  );
}

function equal(a: string, b: string) {
  const x = Buffer.from(a),
    y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function bearer(req: Request, token: string) {
  return equal(req.headers.get("authorization") ?? "", "Bearer " + token);
}

export function ticket(token: string, expires: number) {
  return (
    expires +
    "." +
    createHmac("sha256", token)
      .update("scanner:" + expires)
      .digest("base64url")
  );
}

export function allowed(req: Request, token: string) {
  if (!sameOrigin(req)) return false;
  if (bearer(req, token)) return true;
  const cookie = req.headers
    .get("cookie")
    ?.match(/(?:^|; *)feira_scan=([0-9]+)\.([\w-]+)/);
  if (!cookie || !req.headers.has("origin")) return false;
  const expires = Number(cookie[1]);
  return (
    expires > Date.now() &&
    equal(cookie[1] + "." + cookie[2], ticket(token, expires))
  );
}
