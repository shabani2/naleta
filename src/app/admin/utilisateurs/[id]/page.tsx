import { OperationsFrame, OperationsHeading } from "@/components/admin/operations-frame";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/session";
import { getInternalUser } from "@/features/admin/service";
import { AdminForm } from "@/features/admin/admin-form";
export default async function UserPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requireAdmin(); const { id } = await params;
  const result = await getInternalUser(actor, id);
  if (!result.ok) return <p role="alert">{result.error.message}</p>;
  if (!result.data) notFound();
  const user = result.data;
  return <OperationsFrame><OperationsHeading section="Gestion des accès" title="Gérer le compte"><p className="mt-2 break-all text-sm">{user.email}</p></OperationsHeading><AdminForm mode="update" id={id} title="Identité et permissions" submit="Enregistrer le compte" fields={[
    { name: "sessionVersion", label: "Version", type: "hidden", value: String(user.sessionVersion) },
    { name: "displayName", label: "Nom affiché", value: user.displayName, max: 120, required: true },
    { name: "role", label: "Rôle", value: user.role, options: [{ value: "EDITOR", label: "Rédacteur" }, { value: "ADMIN", label: "Administrateur" }] },
    { name: "isActive", label: "Autoriser la connexion à ce compte", type: "checkbox", value: String(user.isActive) },
  ]} /><AdminForm mode="revoke" id={id} title="Sessions ouvertes" submit="Révoquer les sessions" confirm="Les sessions actuelles seront refusées au prochain accès protégé." fields={[]} />{id !== actor.id && <AdminForm mode="reset" id={id} title="Réinitialiser le mot de passe" submit="Réinitialiser le mot de passe" confirm="Le compte devra changer ce secret avant tout accès à l’administration." fields={[{ name: "password", label: "Nouveau mot de passe temporaire", type: "password", max: 128, required: true }]} />}</OperationsFrame>;
}
