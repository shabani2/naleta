import { getEnv } from "@/lib/env";
export function hasTrustedOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return origin === new URL(request.url).origin || origin === new URL(getEnv().APP_URL).origin;
}
