import { customAlphabet } from "nanoid";

const ADJECTIVES = [
  "quick", "brave", "cool", "dark", "fast", "free", "glad", "good",
  "gray", "huge", "kind", "lazy", "loud", "mild", "neat", "nice",
  "odd", "pale", "rare", "rich", "safe", "slim", "soft", "tall",
  "tame", "warm", "wild", "wise", "calm", "bold",
];

const NOUNS = [
  "cat", "dog", "fox", "owl", "bat", "bee", "ant", "elk",
  "jay", "koi", "ram", "yak", "emu", "gnu", "pup", "cub",
  "hen", "kit", "pea", "ray", "web", "zip", "arc", "bay",
  "cog", "dim", "echo", "fern", "gem", "hue",
];

const nanoidNumbers = customAlphabet("0123456789", 4);

export function generateLocalPart(): string {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  const num = nanoidNumbers();
  return `${adj}${noun}${num}`;
}

export function getMailDomains(): string[] {
  const env = process.env["MAIL_DOMAINS"];
  if (env) {
    return env.split(",").map((d) => d.trim()).filter(Boolean);
  }
  return [process.env["MAIL_DOMAIN"] ?? "tempmail.local"];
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
