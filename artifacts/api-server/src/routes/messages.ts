import { Router, type Request, type Response } from "express";
import { db } from "@workspace/db";
import { mailboxesTable, emailsTable } from "@workspace/db";
import { eq, desc, count } from "drizzle-orm";

const router = Router({ mergeParams: true });

// GET /api/mailbox/:address/messages — list messages
router.get("/mailbox/:address/messages", async (req: Request, res: Response) => {
  const address = (req.params["address"] as string).toLowerCase();
  const limit = Math.min(Math.max(Number(req.query["limit"] ?? 20), 1), 100);
  const offset = Math.max(Number(req.query["offset"] ?? 0), 0);

  const [mailbox] = await db
    .select({ id: mailboxesTable.id })
    .from(mailboxesTable)
    .where(eq(mailboxesTable.address, address))
    .limit(1);

  if (!mailbox) {
    res.status(404).json({ error: "Mailbox not found." });
    return;
  }

  const [{ value: total }] = await db
    .select({ value: count() })
    .from(emailsTable)
    .where(eq(emailsTable.mailboxId, mailbox.id));

  const rows = await db
    .select({
      id: emailsTable.id,
      fromAddress: emailsTable.fromAddress,
      fromName: emailsTable.fromName,
      subject: emailsTable.subject,
      receivedAt: emailsTable.receivedAt,
      isRead: emailsTable.isRead,
      hasAttachments: emailsTable.hasAttachments,
      size: emailsTable.size,
    })
    .from(emailsTable)
    .where(eq(emailsTable.mailboxId, mailbox.id))
    .orderBy(desc(emailsTable.receivedAt))
    .limit(limit)
    .offset(offset);

  res.json({
    messages: rows.map((r) => ({
      ...r,
      receivedAt: r.receivedAt.toISOString(),
    })),
    total: Number(total),
    limit,
    offset,
  });
});

// GET /api/mailbox/:address/messages/:id — read a message
router.get("/mailbox/:address/messages/:id", async (req: Request, res: Response) => {
  const address = (req.params["address"] as string).toLowerCase();
  const messageId = Number(req.params["id"]);

  if (isNaN(messageId)) {
    res.status(400).json({ error: "Invalid message ID." });
    return;
  }

  const [mailbox] = await db
    .select({ id: mailboxesTable.id })
    .from(mailboxesTable)
    .where(eq(mailboxesTable.address, address))
    .limit(1);

  if (!mailbox) {
    res.status(404).json({ error: "Mailbox not found." });
    return;
  }

  const [email] = await db
    .select()
    .from(emailsTable)
    .where(eq(emailsTable.id, messageId))
    .limit(1);

  if (!email || email.mailboxId !== mailbox.id) {
    res.status(404).json({ error: "Message not found." });
    return;
  }

  if (!email.isRead) {
    await db
      .update(emailsTable)
      .set({ isRead: true })
      .where(eq(emailsTable.id, messageId));
  }

  res.json({
    id: email.id,
    mailboxId: email.mailboxId,
    fromAddress: email.fromAddress,
    fromName: email.fromName,
    toAddress: email.toAddress,
    subject: email.subject,
    bodyText: email.bodyText,
    bodyHtml: email.bodyHtml,
    rawHeaders: email.rawHeaders,
    receivedAt: email.receivedAt.toISOString(),
    isRead: true,
    hasAttachments: email.hasAttachments,
    attachments: email.attachments,
    size: email.size,
  });
});

// DELETE /api/mailbox/:address/messages — delete all messages
router.delete("/mailbox/:address/messages", async (req: Request, res: Response) => {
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

  const result = await db
    .delete(emailsTable)
    .where(eq(emailsTable.mailboxId, mailbox.id))
    .returning({ id: emailsTable.id });

  res.json({ deleted: result.length, message: `Deleted ${result.length} message(s).` });
});

// DELETE /api/mailbox/:address/messages/:id — delete a specific message
router.delete("/mailbox/:address/messages/:id", async (req: Request, res: Response) => {
  const address = (req.params["address"] as string).toLowerCase();
  const messageId = Number(req.params["id"]);

  if (isNaN(messageId)) {
    res.status(400).json({ error: "Invalid message ID." });
    return;
  }

  const [mailbox] = await db
    .select({ id: mailboxesTable.id })
    .from(mailboxesTable)
    .where(eq(mailboxesTable.address, address))
    .limit(1);

  if (!mailbox) {
    res.status(404).json({ error: "Mailbox not found." });
    return;
  }

  const [email] = await db
    .select({ id: emailsTable.id, mailboxId: emailsTable.mailboxId })
    .from(emailsTable)
    .where(eq(emailsTable.id, messageId))
    .limit(1);

  if (!email || email.mailboxId !== mailbox.id) {
    res.status(404).json({ error: "Message not found." });
    return;
  }

  await db.delete(emailsTable).where(eq(emailsTable.id, messageId));

  res.json({ deleted: 1, message: "Message deleted." });
});

export default router;
