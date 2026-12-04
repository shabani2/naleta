import { getSiteIdentity } from "@/lib/site";
export const metadata = { title: "Mentions légales" };
export default async function LegalPage() {
  const site = await getSiteIdentity();
  return <div className="mx-auto max-w-3xl space-y-6 px-4 py-12"><h1 className="font-display text-3xl font-bold">Mentions légales</h1>{site.legalApproved ? <p className="whitespace-pre-wrap break-words leading-relaxed">{site.legalNotice}</p> : <p>Les mentions légales attendent la validation du responsable du site.</p>}</div>;
}
