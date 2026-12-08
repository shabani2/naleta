import { OperationsFrame, OperationsHeading } from "@/components/admin/operations-frame";
import styles from "@/components/admin/operations.module.css";
import { requireAdmin } from "@/lib/session";
import { getSiteIdentity } from "@/lib/site";
import { getOtherSocialLinks, getSocialNetworkLinks, SOCIAL_NETWORKS, SOCIAL_URL_LIMIT } from "@/lib/social-networks";
import { AdminForm } from "@/features/admin/admin-form";
import { SmtpDiagnostic } from "./smtp-diagnostic";
export default async function SettingsPage() {
  await requireAdmin();
  const site = await getSiteIdentity();
  const networks = getSocialNetworkLinks(site.socialLinks);
  const otherLinks = getOtherSocialLinks(site.socialLinks);
  return <OperationsFrame>
    <OperationsHeading section="Configuration" title="Paramètres du site" description="Gérez l’identité de Naleta, ses coordonnées et ses liens officiels." />
    <div className={styles.settingsGrid}>
      <nav className={styles.settingsNav} aria-label="Sections des paramètres">
        <p className="text-sm font-semibold">Sur cette page</p>
        <a href="#identite-publique">Identité publique</a>
        <a href="#settings-social-facebook">Réseaux sociaux</a>
        <a href="#settings-legalNotice">Informations légales</a>
        <a href="#diagnostic-messagerie">Diagnostic de la messagerie</a>
      </nav>
      <div className={`space-y-5 ${styles.settingsBody}`}>
        <div id="identite-publique" className={styles.anchor}>
          <p className="mb-3 max-w-3xl text-sm text-muted-foreground">Pour activer une icône dans le pied de page, indiquez l’adresse HTTPS du compte officiel de Naleta. Sans adresse, l’icône reste visible et non cliquable.</p>
          <AdminForm mode="settings" title="Identité publique" submit="Enregistrer les paramètres" fields={[
    { name: "version", label: "Version", type: "hidden", value: String(site.version) },
    { name: "name", label: "Nom du site", value: site.name, max: 80, required: true },
    { name: "tagline", label: "Slogan", value: site.tagline, max: 150, required: true },
    { name: "description", label: "Description générale", type: "textarea", value: site.description, max: 500, required: true },
    { name: "contactEmail", label: "Adresse email publique", type: "email", value: site.contactEmail ?? "", max: 254 },
    ...SOCIAL_NETWORKS.map(({ key, label, placeholder }) => ({ name: `social-${key}`, label: `Adresse ${label}`, value: networks[key] ?? "", placeholder, max: SOCIAL_URL_LIMIT, type: "url" as const })),
    { name: "socialLinks", label: "Autres liens publics (5 maximum)", type: "textarea", value: otherLinks.map((l) => `${l.label} | ${l.url}`).join("\n"), max: 3000, placeholder: "Nom | https://adresse" },
    { name: "legalNotice", label: "Mentions légales", type: "textarea", value: site.legalNotice, max: 20000 },
    { name: "privacyPolicy", label: "Politique de confidentialité", type: "textarea", value: site.privacyPolicy, max: 20000 },
    { name: "legalApproved", label: "Publier ces deux textes après leur validation par le responsable du site", type: "checkbox", value: String(site.legalApproved) },
          ]} />
        </div>
        <div id="diagnostic-messagerie" className={styles.anchor}><SmtpDiagnostic /></div>
      </div>
    </div>
  </OperationsFrame>;
}
