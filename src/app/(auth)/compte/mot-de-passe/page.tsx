import { redirect } from "next/navigation";
import { AuthFrame } from "@/components/trust/auth-frame";
import { AdminForm } from "@/features/admin/admin-form";
import { getSessionUser } from "@/lib/session";

export const metadata = { title: "Changer le mot de passe", robots: { index: false, follow: false } };

export default async function PasswordPage() {
  const user = await getSessionUser(true);
  if (!user) redirect("/connexion");

  return (
    <AuthFrame category="Sécurité du compte" title="Changer votre mot de passe"
      intro="Choisissez un mot de passe propre à votre compte Naleta. Vous devrez vous reconnecter après l’enregistrement.">
      <AdminForm mode="password" title="Votre mot de passe" submit="Changer le mot de passe" fields={[
        { name: "currentPassword", label: "Mot de passe actuel", type: "password", max: 512, required: true },
        { name: "password", label: "Nouveau mot de passe", type: "password", max: 128, required: true },
        { name: "confirmation", label: "Confirmer le nouveau mot de passe", type: "password", max: 128, required: true },
      ]} />
    </AuthFrame>
  );
}
