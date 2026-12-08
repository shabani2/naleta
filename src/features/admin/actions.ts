"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { signOut } from "@/auth";
import { getSessionUser } from "@/lib/session";
import { isSocialNetworkUrl, SOCIAL_NETWORKS, type SiteSocialLink } from "@/lib/social-networks";
import { changeOwnPassword, createInternalUser, resetInternalPassword, revokeInternalSessions, saveSettings, updateInternalUser } from "./service";

export type AdminState = { error?: string; success?: string };
const value = (f: FormData, k: string) => String(f.get(k) ?? "");
export async function adminMutation(mode: string, id: string, _state: AdminState, form: FormData): Promise<AdminState> {
  const user = await getSessionUser(mode === "password");
  if (!user) return { error: "Session expirée. Reconnectez-vous pour continuer." };
  let nextId: string | undefined;
  let logout = false;
  try {
    if (mode === "create") {
      const result = await createInternalUser(user, { email: value(form, "email"), displayName: value(form, "displayName"), role: value(form, "role"), password: value(form, "password") });
      if (!result.ok) return { error: result.error.message };
      nextId = result.data.id;
    } else if (mode === "update") {
      const result = await updateInternalUser(user, id, { displayName: value(form, "displayName"), role: value(form, "role"), isActive: value(form, "isActive") === "true", sessionVersion: Number(value(form, "sessionVersion")) });
      if (!result.ok) return { error: result.error.message };
      logout = id === user.id;
    } else if (mode === "reset" || mode === "revoke") {
      if (value(form, "confirmed") !== "true") return { error: "Confirmation absente. Confirmez cette opération." };
      const result = mode === "reset" ? await resetInternalPassword(user, id, value(form, "password")) : await revokeInternalSessions(user, id);
      if (!result.ok) return { error: result.error.message };
      logout = id === user.id;
    } else if (mode === "password") {
      const result = await changeOwnPassword(user, { currentPassword: value(form, "currentPassword"), password: value(form, "password"), confirmation: value(form, "confirmation") });
      if (!result.ok) return { error: result.error.message };
      logout = true;
    } else if (mode === "settings") {
      const links: SiteSocialLink[] = [];
      for (const { key, label } of SOCIAL_NETWORKS) {
        const url = value(form, `social-${key}`).trim();
        if (!url) continue;
        if (!isSocialNetworkUrl(url, key)) return { error: `${label} : indiquez une adresse HTTPS de ce réseau.` };
        links.push({ label, url, platform: key });
      }
      const otherLinks = value(form, "socialLinks").split("\n").filter((line) => line.trim()).map((line): SiteSocialLink => {
        const [label, ...url] = line.split("|");
        return { label: label.trim(), url: url.join("|").trim(), platform: "other" };
      });
      links.push(...otherLinks);
      const result = await saveSettings(user, { name: value(form, "name"), tagline: value(form, "tagline"), description: value(form, "description"), contactEmail: value(form, "contactEmail").trim(), socialLinks: links, legalNotice: value(form, "legalNotice"), privacyPolicy: value(form, "privacyPolicy"), legalApproved: value(form, "legalApproved") === "true", version: Number(value(form, "version")) });
      if (!result.ok) return { error: result.error.message };
      revalidatePath("/", "layout");
    } else return { error: "Action inconnue. Rechargez la page." };
  } catch {
    return { error: "Enregistrement impossible. Réessayez dans quelques instants." };
  }
  revalidatePath("/admin", "layout");
  if (logout) await signOut({ redirectTo: "/connexion?changement=effectue" });
  if (nextId) redirect(`/admin/utilisateurs/${nextId}`);
  return { success: "Modification enregistrée." };
}
