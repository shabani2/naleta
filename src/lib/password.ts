import { scrypt as scryptCallback, randomBytes, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);

// scrypt éprouvé (Node.js natif) : N=16384, r=8, p=1, clé 64 octets.
const N = 16384;
const R = 8;
const P = 1;
const KEY_LENGTH = 64;
const SALT_LENGTH = 16;

function encode(params: { salt: Buffer; hash: Buffer }): string {
  return `scrypt$${N}$${R}$${P}$${params.salt.toString("base64")}$${params.hash.toString("base64")}`;
}

function decode(stored: string): { salt: Buffer; hash: Buffer } | null {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return null;
  const [, n, r, p, saltB64, hashB64] = parts;
  if (Number(n) !== N || Number(r) !== R || Number(p) !== P) return null;
  try {
    return { salt: Buffer.from(saltB64, "base64"), hash: Buffer.from(hashB64, "base64") };
  } catch {
    return null;
  }
}

/** Hache un mot de passe (jamais de mot de passe en clair en base). */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_LENGTH);
  const hash = (await scrypt(password, salt, KEY_LENGTH)) as Buffer;
  return encode({ salt, hash });
}

/** Vérifie un mot de passe en temps constant. */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const decoded = decode(stored);
  if (!decoded) return false;
  const candidate = (await scrypt(password, decoded.salt, KEY_LENGTH)) as Buffer;
  if (candidate.length !== decoded.hash.length) return false;
  return timingSafeEqual(candidate, decoded.hash);
}
