import { requireAdmin } from "@/lib/session";
import { getSiteIdentity } from "@/lib/site";
import { AdminForm } from "@/features/admin/admin-form";
export default async function SettingsPage() {
  await requireAdmin(); const site = await getSiteIdentity();
  return <div className="space-y-6"><h1 className="font-display text-3xl font-bold">Paramètres du site</h1><p>Les modifications s’appliquent aux pages publiques et aux métadonnées.</p><AdminForm mode="settings" title="Identité publique" submit="Enregistrer les paramètres" fields={[
    { name: "version", label: "Version", type: "hidden", value: String(site.version) },
    { name: "name", label: "Nom du site", value: site.name, max: 80, required: true },
    { name: "tagline", label: "Slogan", value: site.tagline, max: 150, required: true },
    { name: "description", label: "Description générale", type: "textarea", value: site.description, max: 500, required: true },
    { name: "contactEmail", label: "Adresse email publique", type: "email", value: site.contactEmail ?? "", max: 254 },
    { name: "socialLinks", label: "Liens sociaux", type: "textarea", value: site.socialLinks.map((l) => `${l.label} | ${l.url}`).join("\n"), max: 3000, hint: "Une ligne par lien : Nom | https://adresse. Cinq liens maximum." },
    { name: "legalNotice", label: "Mentions légales", type: "textarea", value: site.legalNotice, max: 20000 },
    { name: "privacyPolicy", label: "Politique de confidentialité", type: "textarea", value: site.privacyPolicy, max: 20000 },
    { name: "legalApproved", label: "Publier ces deux textes après leur validation par le responsable du site", type: "checkbox", value: String(site.legalApproved), hint: "Aucun texte juridique n’est généré automatiquement." },
  ]} /></div>;
}
