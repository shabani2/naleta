import { TrustDocument } from "@/components/trust/trust-document";
import { getSiteIdentity } from "@/lib/site";

export const metadata = { title: "Confidentialité" };

export default async function PrivacyPage() {
  const site = await getSiteIdentity();
  return <TrustDocument kind="privacy" approved={site.legalApproved} text={site.privacyPolicy} />;
}
