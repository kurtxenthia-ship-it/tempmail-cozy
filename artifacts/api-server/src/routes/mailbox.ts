import { Router, type Request, type Response } from "express";
import { db } from "@workspace/db";
import { mailboxesTable, emailsTable } from "@workspace/db";
import { eq, and, gt, count } from "drizzle-orm";
import {
  generateLocalPart,
  getMailDomains,
  getPrimaryDomain,
  isValidLocalPart,
  isValidDomain,
  DEFAULT_TTL_SECONDS,
  MAX_TTL_SECONDS,
  MIN_TTL_SECONDS,
} from "../lib/mailUtils";

const router = Router();

// POST /api/mailbox — create a new temp mailbox
router.post("/mailbox", async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as {
    address?: string;
    domain?: string;
    ttlSeconds?: number;
  };

  const domains = getMailDomains();
  const requestedDomain = body.domain?.toLowerCase() ?? getPrimaryDomain();

  if (!isValidDomain(requestedDomain, domains)) {
    res.status(400).json({ error: `Domain '${requestedDomain}' is not allowed. Valid domains: ${domains.join(", ")}` });
    return;
  }

  let local: string;
  if (body.address) {
    local = body.address.toLowerCase().replace(/@.*$/, "");
    if (!isValidLocalPart(local)) {
      res.status(400).json({ error: "Invalid address. Use only lowercase letters, numbers, dots, hyphens, underscores (2-64 chars)." });
      return;
    }
  } else {
    local = generateLocalPart();
  }

  const address = `${local}@${requestedDomain}`;

  const ttlSeconds = Math.min(
    Math.max(body.ttlSeconds ?? DEFAULT_TTL_SECONDS, MIN_TTL_SECONDS),
    MAX_TTL_SECONDS,
  );

  const expiresAt = new Date(Date.now() + ttlSeconds * 1000);

  const existing = await db
    .select({ id: mailboxesTable.id })
    .from(mailboxesTable)
    .where(eq(mailboxesTable.address, address))
    .limit(1);

  if (existing.length > 0) {
    res.status(409).json({ error: `Mailbox '${address}' already exists.` });
    return;
  }

  const [mailbox] = await db
    .insert(mailboxesTable)
    .values({ local, domain: requestedDomain, address, expiresAt })
    .returning();

  res.status(201).json({
    id: mailbox.id,
    address: mailbox.address,
    local: mailbox.local,
    domain: mailbox.domain,
    expiresAt: mailbox.expiresAt.toISOString(),
    createdAt: mailbox.createdAt.toISOString(),
    messageCount: 0,
  });
});

// GET /api/mailbox/:address — get mailbox info
router.get("/mailbox/:address", async (req: Request, res: Response) => {
  const address = (req.params["address"] as string).toLowerCase();

  const [mailbox] = await db
    .select()
    .from(mailboxesTable)
    .where(eq(mailboxesTable.address, address))
    .limit(1);

  if (!mailbox) {
    res.status(404).json({ error: "Mailbox not found." });
    return;
  }

  const [{ value: messageCount }] = await db
    .select({ value: count() })
    .from(emailsTable)
    .where(eq(emailsTable.mailboxId, mailbox.id));

  res.json({
    id: mailbox.id,
    address: mailbox.address,
    local: mailbox.local,
    domain: mailbox.domain,
    expiresAt: mailbox.expiresAt.toISOString(),
    createdAt: mailbox.createdAt.toISOString(),
    messageCount: Number(messageCount),
  });
});

// DELETE /api/mailbox/:address — delete mailbox and all messages
router.delete("/mailbox/:address", async (req: Request, res: Response) => {
  const address = (req.params["address"] as string).toLowerCase();

  const [mailbox] = await db
    .select({ id: mailboxesTable.id })
    .from(mailboxesTable)
    .where(eq(mailboxesTable.address, address))
    .limit(1);

  if (!mailbox) {
    res.status(404).json({ error: "Mailbox not found." });
    return;
  }

  await db.delete(mailboxesTable).where(eq(mailboxesTable.id, mailbox.id));

  res.json({ deleted: 1, message: `Mailbox '${address}' and all its messages have been deleted.` });
});

// GET /api/domains — list available domains
router.get("/domains", (_req: Request, res: Response) => {
  const domains = getMailDomains();
  res.json({ domains, primary: domains[0] });
});

export default router;
