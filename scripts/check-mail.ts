import { verifyMailTransport } from "../src/features/notifications/email";
import { getEnv } from "../src/lib/env";

verifyMailTransport(getEnv()).then((outcome) => {
  console.info(JSON.stringify({ operation: "check-mail", outcome }));
  if (outcome !== "authenticated" && outcome !== "disabled") process.exitCode = 1;
}).catch(() => {
  console.error("Diagnostic SMTP indisponible.");
  process.exitCode = 1;
});
