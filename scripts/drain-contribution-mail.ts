import { drainContributionMail } from "../src/features/notifications/outbox";
import { db } from "../src/lib/db";

drainContributionMail().then((checked) => {
  console.info(JSON.stringify({ operation: "drain-contribution-mail", checked }));
}).catch(() => {
  console.error("Traitement de la file de notifications interrompu.");
  process.exitCode = 1;
}).finally(() => db.$disconnect());
