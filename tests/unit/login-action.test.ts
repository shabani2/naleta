import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthError, CredentialsSignin } from "next-auth";

const { signIn, headerList } = vi.hoisted(() => ({ signIn: vi.fn(), headerList: new Headers() }));
vi.mock("@/auth", () => ({ signIn, signOut: vi.fn() }));
// Charge les vraies classes Auth.js sans initialiser son environnement Next.js.
vi.mock("next-auth", async () => import(new URL("../@auth/core/errors.js", import.meta.resolve("next-auth")).href));
vi.mock("next/headers", () => ({ headers: async () => headerList }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

import { loginAction } from "@/app/(auth)/connexion/actions";

function credentials(): FormData {
  const form = new FormData();
  form.set("email", "demo@example.test");
  form.set("password", "isolated-test-password");
  return form;
}

describe("connexion interne", () => {
  beforeEach(() => vi.clearAllMocks());

  it("conserve une erreur générique pour les identifiants refusés", async () => {
    signIn.mockRejectedValue(new CredentialsSignin());
    await expect(loginAction({}, credentials())).resolves.toEqual({
      error: "Connexion refusée. Vérifiez votre email et votre mot de passe.",
    });
  });

  it("ne présente pas une panne d’authentification comme un mauvais mot de passe", async () => {
    signIn.mockRejectedValue(new AuthError("private infrastructure detail"));
    const state = await loginAction({}, credentials());
    expect(state.error).toBe("Connexion indisponible. Réessayez dans quelques instants.");
    expect(state.error).not.toContain("private infrastructure detail");
  });

  it("laisse la redirection de connexion réussie atteindre Next.js", async () => {
    const redirect = Object.assign(new Error("redirect"), { digest: "NEXT_REDIRECT;replace;/admin;303;" });
    signIn.mockRejectedValue(redirect);
    await expect(loginAction({}, credentials())).rejects.toBe(redirect);
  });
});
