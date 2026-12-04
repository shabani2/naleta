import Link from "next/link";
import { BrandLogo } from "@/components/layout/brand-logo";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { AdminForm } from "@/features/admin/admin-form";
export const metadata = { title: "Changer le mot de passe", robots: { index: false, follow: false } };
export default async function PasswordPage() {
  const user = await getSessionUser(true); if (!user) redirect("/connexion");
  return <main id="contenu" className="mx-auto max-w-3xl space-y-6 px-4 py-12"><Link href="/" className="inline-flex" aria-label="Naleta Story — accueil"><BrandLogo decorative /></Link><h1 className="font-display text-3xl font-bold">Changer votre mot de passe</h1><p>{user.mustChangePassword ? "Remplacez votre mot de passe temporaire pour accéder à l’administration." : "Après le changement, reconnectez-vous avec votre nouveau mot de passe."}</p><AdminForm mode="password" title="Votre mot de passe" submit="Changer le mot de passe" fields={[
    { name: "currentPassword", label: "Mot de passe actuel", type: "password", max: 512, required: true },
    { name: "password", label: "Nouveau mot de passe", type: "password", max: 128, required: true, hint: "14 caractères minimum. Choisissez un secret unique." },
    { name: "confirmation", label: "Confirmer le nouveau mot de passe", type: "password", max: 128, required: true },
  ]} /></main>;
}
