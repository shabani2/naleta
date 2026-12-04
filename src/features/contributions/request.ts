import { isIP } from "node:net";

/** Le proxy de confiance doit écraser cet en-tête, jamais ajouter une IP fournie. */
export function contributionClientIp(headers: Pick<Headers, "get">, trustProxy: boolean): string {
  if (!trustProxy) return "unknown";
  const value = headers.get("x-real-ip")?.trim();
  return value && isIP(value) ? value : "unknown";
}
