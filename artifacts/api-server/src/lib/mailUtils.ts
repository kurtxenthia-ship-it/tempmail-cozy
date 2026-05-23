import { customAlphabet } from "nanoid";

const nanoidAlphanumeric = customAlphabet("abcdefghijklmnopqrstuvwxyz0123456789", 10);

export function generateLocalPart(): string {
  return nanoidAlphanumeric();
}

export function getMailDomains(): string[] {
  const env = process.env["MAIL_DOMAINS"];
  if (env) {
    return env.split(",").map((d) => d.trim()).filter(Boolean);
  }
  return [process.env["MAIL_DOMAIN"] ?? "tmpinbox.io"];
}

export function getPrimaryDomain(): string {
  return getMailDomains()[0];
}

export function isValidLocalPart(local: string): boolean {
  return /^[a-z0-9][a-z0-9._-]{0,62}[a-z0-9]$/.test(local) || /^[a-z0-9]{1,64}$/.test(local);
}

export function isValidDomain(domain: string, allowed: string[]): boolean {
  return allowed.includes(domain.toLowerCase());
}

export const DEFAULT_TTL_SECONDS = 24 * 60 * 60; // 24 hours
export const MAX_TTL_SECONDS = 30 * 24 * 60 * 60; // 30 days
export const MIN_TTL_SECONDS = 60;
