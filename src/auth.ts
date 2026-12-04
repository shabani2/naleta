import type {} from "next-auth/jwt";
import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";

import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { newId, normalizeEmail } from "@/lib/slug";
import { verifyPassword } from "@/lib/password";
import { hashKey } from "@/features/media/validation";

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

const ATTEMPT_WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;

const credentialsSchema = z.object({
  email: z.string().trim().min(1).max(254),
  password: z.string().min(1).max(512),
});

async function pruneAttempts(): Promise<void> {
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
  await db.loginAttempt.deleteMany({ where: { createdAt: { lt: cutoff } } }).catch(() => undefined);
}

function attemptKey(email: string, ip: string): string {
  return hashKey(`${email}|${ip}`);
}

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
        ip: { label: "IP", type: "hidden" },
      },
      async authorize(raw) {
        const parsed = credentialsSchema.safeParse(raw);
        const email = normalizeEmail(String(parsed.success ? parsed.data.email : ""));
        const ip = typeof raw?.ip === "string" ? raw.ip : "unknown";
        const key = attemptKey(email || "invalid", ip);
        await pruneAttempts();
        const windowStart = new Date(Date.now() - ATTEMPT_WINDOW_MS);
        const recent = await db.loginAttempt.count({
          where: { key, createdAt: { gte: windowStart } },
        });
        if (!parsed.success || recent >= MAX_ATTEMPTS) {
          if (parsed.success && email) {
            await db.loginAttempt
              .create({ data: { id: newId(), key } })
              .catch(() => undefined);
          }
          // Message générique : ne révèle ni l'existence du compte ni le quota.
          return null;
        }
        const user = await db.user.findUnique({ where: { email } });
        const valid =
          user !== null &&
          user.isActive &&
          (await verifyPassword(parsed.data.password, user.passwordHash));
        if (!valid || !user) {
          await db.$transaction(async (tx) => {
            await tx.loginAttempt.create({ data: { id: newId(), key } });
            await audit(tx, {
              action: "auth.login_failed",
              entityType: "User",
              entityId: user?.id,
              metadata: undefined,
            });
          }).catch(() => undefined);
          return null;
        }
        await db.$transaction(async (tx) => {
          await tx.loginAttempt.deleteMany({ where: { key } });
          await audit(tx, {
            action: "auth.login_succeeded",
            entityType: "User",
            entityId: user.id,
            actorId: user.id,
            metadata: undefined,
          });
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
