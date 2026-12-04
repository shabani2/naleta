import { getSiteIdentity } from "@/lib/site";
export const metadata = { title: "Confidentialité" };
export default async function PrivacyPage() {
  const site = await getSiteIdentity();
  return <div className="mx-auto max-w-3xl space-y-6 px-4 py-12"><h1 className="font-display text-3xl font-bold">Politique de confidentialité</h1>{site.legalApproved ? <p className="whitespace-pre-wrap break-words leading-relaxed">{site.privacyPolicy}</p> : <p>La politique de confidentialité attend la validation du responsable du site.</p>}</div>;
}
