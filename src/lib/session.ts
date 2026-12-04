import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import { isAdmin, isStaff, type SessionUser } from "@/lib/permissions";

/**
 * Session vérifiée en base à chaque accès protégé : compte actif ET
 * version de session à jour. Le middleware ne fait que rediriger ;
 * ces gardes sont la frontière de confiance.
 */
export async function getSessionUser(allowTemporary = false): Promise<SessionUser | null> {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;
  const user = await db.user.findUnique({ where: { id } });
  if (!user || !user.isActive) return null;
  if (user.sessionVersion !== (session?.user?.sessionVersion ?? -1)) return null;
  if (user.mustChangePassword && !allowTemporary) return null;
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    isActive: user.isActive,
    sessionVersion: user.sessionVersion,
    mustChangePassword: user.mustChangePassword,
  };
}

export async function requireStaff(): Promise<SessionUser> {
  const user = await getSessionUser(true);
  if (user?.mustChangePassword) redirect("/compte/mot-de-passe");
  if (!isStaff(user)) redirect("/connexion?erreur=acces");
  return user as SessionUser;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await getSessionUser(true);
  if (user?.mustChangePassword) redirect("/compte/mot-de-passe");
  if (isStaff(user) && !isAdmin(user)) redirect("/admin?erreur=acces");
  if (!isAdmin(user)) redirect("/connexion?erreur=acces");
  return user as SessionUser;
}
