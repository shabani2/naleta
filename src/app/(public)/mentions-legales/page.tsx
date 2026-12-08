import { TrustDocument } from "@/components/trust/trust-document";
import { getSiteIdentity } from "@/lib/site";

export const metadata = { title: "Mentions légales" };

export default async function LegalPage() {
  const site = await getSiteIdentity();
  return <TrustDocument kind="legal" approved={site.legalApproved} text={site.legalNotice} />;
}
