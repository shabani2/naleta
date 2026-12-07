import { isIP } from "node:net";

/** À activer uniquement derrière un proxy qui remplace l'en-tête transmis. */
export function trustedClientIp(headers: Pick<Headers, "get">, trustProxy: boolean): string | null {
  if (!trustProxy) return null;
  const value = headers.get("x-real-ip")?.trim();
  return value && isIP(value) ? value : null;
}
