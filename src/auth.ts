import type {} from "next-auth/jwt";
import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";

import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { normalizeEmail } from "@/lib/slug";
import { verifyPassword } from "@/lib/password";
import { releaseLoginAttempt, reserveLoginAttempt } from "@/lib/login-quota";
import { trustedClientIp } from "@/lib/request-origin";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      displayName: string;
      role: "ADMIN" | "EDITOR";
      sessionVersion: number;
    } & DefaultSession["user"];
  }
  interface User {
    displayName: string;
    role: "ADMIN" | "EDITOR";
    sessionVersion: number;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    sub?: string;
    displayName?: string;
    role?: "ADMIN" | "EDITOR";
    sessionVersion?: number;
  }
}

const credentialsSchema = z.object({
  email: z.string().trim().min(1).max(254),
  password: z.string().min(1).max(512),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: getEnv().AUTH_TRUST_HOST || process.env["NODE_ENV"] === "development",
  secret: getEnv().AUTH_SECRET,
  session: {
    strategy: "jwt",
    // Session courte : une journée de travail. La version de session en base
    // révoque les jetons à chaque désactivation ou reset (vérifiée à chaque accès).
    maxAge: 8 * 60 * 60,
  },
  pages: { signIn: "/connexion" },
  providers: [
    Credentials({
      name: "Identifiants",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Mot de passe", type: "password" },
      },
      async authorize(raw, request) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;
        const email = normalizeEmail(parsed.data.email);
        const ip = trustedClientIp(request.headers, getEnv().CONTRIBUTION_TRUST_PROXY);
        const reservation = await reserveLoginAttempt(email, ip);
        if (!reservation) return null;
        const user = await db.user.findUnique({ where: { email } });
        const valid =
          user !== null &&
          user.isActive &&
          (await verifyPassword(parsed.data.password, user.passwordHash));
        if (!valid || !user) {
          await audit(db, {
            action: "auth.login_failed",
            entityType: "User",
            entityId: user?.id,
          }).catch(() => undefined);
          return null;
        }
        await releaseLoginAttempt(reservation).catch(() => undefined);
        await audit(db, {
          action: "auth.login_succeeded",
          entityType: "User",
          entityId: user.id,
          actorId: user.id,
        }).catch(() => undefined);
        return {
          id: user.id,
          email: user.email,
          displayName: user.displayName,
          role: user.role,
          sessionVersion: user.sessionVersion,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.displayName = user.displayName;
        token.role = user.role;
        token.sessionVersion = user.sessionVersion;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
        session.user.displayName = token.displayName ?? "";
        if (token.role) session.user.role = token.role;
        session.user.sessionVersion = token.sessionVersion ?? 0;
      }
      return session;
    },
  },
});
