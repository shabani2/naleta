"use server";

import { AuthError } from "next-auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { signIn, signOut } from "@/auth";

const loginSchema = z.object({
  email: z.string().trim().min(1, "Email requis").max(254),
  password: z.string().min(1, "Mot de passe requis").max(512),
  next: z.string().startsWith("/").max(200).optional(),
});

export interface LoginState {
  error?: string;
}

/** Connexion interne : message générique, jamais de détail sur l'échec. */
export async function loginAction(_state: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") || undefined,
  });
  if (!parsed.success) {
    return { error: "Connexion refusée. Vérifiez votre email et votre mot de passe." };
  }
  const headerList = await headers();
  const forwarded = headerList.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || headerList.get("x-real-ip")?.trim() || "unknown";
  const next = parsed.data.next && parsed.data.next.startsWith("/admin") ? parsed.data.next : "/admin";
  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      ip,
      redirectTo: next,
    });
  } catch (error) {
    // NEXT_REDIRECT signale le succès : laisser Next rediriger.
    if (error instanceof Error && "digest" in error && typeof error.digest === "string" && error.digest.startsWith("NEXT_REDIRECT")) {
      throw error;
    }
    if (error instanceof AuthError) {
      return {
        error: error.type === "CredentialsSignin"
          ? "Connexion refusée. Vérifiez votre email et votre mot de passe."
          : "Connexion indisponible. Réessayez dans quelques instants.",
      };
    }
    throw error;
  }
  redirect(next);
}

export async function logoutAction(): Promise<void> {
  await signOut({ redirectTo: "/" });
}
