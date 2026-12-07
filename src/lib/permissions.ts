import type { Role } from "@prisma/client";

export type SessionUser = {
  id: string;
  email: string;
  displayName: string;
  role: Role;
  isActive: boolean;
  sessionVersion: number;
  mustChangePassword?: boolean;
};

export type Action =
  | "article.create"
  | "article.update"
  | "article.submit"
  | "article.publish"
  | "article.unpublish"
  | "article.delete"
  | "category.manage"
  | "media.upload"
  | "media.delete"
  | "contribution.review"
  | "contribution.manage"
  | "comment.moderate";

const EDITOR_ACTIONS: ReadonlySet<Action> = new Set([
  "article.create",
  "article.update",
  "article.submit",
  "media.upload",
  "contribution.review",
  "comment.moderate",
]);

const ADMIN_ACTIONS: ReadonlySet<Action> = new Set([
  "article.create",
  "article.update",
  "article.submit",
  "article.publish",
  "article.unpublish",
  "article.delete",
  "category.manage",
  "media.upload",
  "media.delete",
  "contribution.review",
  "comment.moderate",
  "contribution.manage",
]);

/** Autorisations serveur : refus par défaut, rôle ADMIN ou EDITOR actif requis. */
export function can(user: SessionUser | null, action: Action): boolean {
  if (!user || !user.isActive || user.mustChangePassword) return false;
  if (user.role === "ADMIN") return ADMIN_ACTIONS.has(action);
  if (user.role === "EDITOR") return EDITOR_ACTIONS.has(action);
  return false;
}

export function isAdmin(user: SessionUser | null): boolean {
  return !!user && user.isActive && !user.mustChangePassword && user.role === "ADMIN";
}

export function isStaff(user: SessionUser | null): boolean {
  return !!user && user.isActive && !user.mustChangePassword && (user.role === "ADMIN" || user.role === "EDITOR");
}
