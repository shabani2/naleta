import { trustedClientIp } from "@/lib/request-origin";

export function contributionClientIp(headers: Pick<Headers, "get">, trustProxy: boolean): string {
  return trustedClientIp(headers, trustProxy) ?? "unknown";
}
