import { requireAdmin } from "@/lib/session";
import { AdminForm } from "@/features/admin/admin-form";
export default async function NewUserPage() {
  await requireAdmin();
  return <div className="space-y-6"><h1 className="font-display text-3xl font-bold">Créer un compte interne</h1><p>Transmettez le mot de passe temporaire par un canal privé convenu.</p><AdminForm mode="create" title="Identité et accès" submit="Créer le compte" fields={[
    { name: "email", label: "Adresse email", type: "email", max: 254, required: true },
    { name: "displayName", label: "Nom affiché", max: 120, required: true },
    { name: "role", label: "Rôle", value: "EDITOR", options: [{ value: "EDITOR", label: "Rédacteur" }, { value: "ADMIN", label: "Administrateur" }] },
    { name: "password", label: "Mot de passe temporaire", type: "password", max: 128, required: true, hint: "14 caractères minimum. Utilisez un secret unique généré par votre gestionnaire." },
  ]} /></div>;
}
