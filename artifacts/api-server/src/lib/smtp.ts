import SMTPServer from "smtp-server";
import { simpleParser } from "mailparser";
import { db } from "@workspace/db";
import { mailboxesTable, emailsTable } from "@workspace/db";
import { eq, and, gt } from "drizzle-orm";
import { logger } from "./logger";

type Attachment = {
  filename: string | null;
  contentType: string;
  size: number;
  contentId: string | null;
};

export function createSmtpServer(): SMTPServer.SMTPServer {
  const server = new SMTPServer.SMTPServer({
    authOptional: true,
    disabledCommands: ["AUTH"],
    allowInsecureAuth: true,
    logger: false,
    banner: "TempMail SMTP ready",

    onRcptTo(address, session, callback) {
      const to = address.address?.toLowerCase();
      if (!to) {
        return callback(new Error("Invalid recipient"));
      }
      logger.info({ to }, "SMTP RCPT TO");
      callback();
    },

    async onData(stream, session, callback) {
      try {
        const chunks: Buffer[] = [];
        for await (const chunk of stream) {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        }
        const rawMessage = Buffer.concat(chunks);
        const size = rawMessage.length;

        const parsed = await simpleParser(rawMessage);

        const recipients = session.envelope.rcptTo.map((r) =>
          r.address.toLowerCase(),
        );

        for (const toAddress of recipients) {
          const now = new Date();
          const [mailbox] = await db
            .select()
            .from(mailboxesTable)
            .where(
              and(
                eq(mailboxesTable.address, toAddress),
                gt(mailboxesTable.expiresAt, now),
              ),
            )
            .limit(1);

          if (!mailbox) {
            logger.info(
              { toAddress },
              "SMTP: no active mailbox found, discarding",
            );
            continue;
          }

          const fromValue = parsed.from?.value?.[0];
          const fromAddress =
            fromValue?.address ?? session.envelope.mailFrom
              ? (session.envelope.mailFrom as { address: string }).address
              : "unknown@unknown";
          const fromName = fromValue?.name ?? null;
          const subject = parsed.subject ?? null;
          const bodyText = parsed.text ?? null;
          const bodyHtml = parsed.html || null;
          const rawHeaders = parsed.headers
            ? [...parsed.headers.entries()]
                .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
                .join("\r\n")
            : "";

          const attachments: Attachment[] = (parsed.attachments ?? []).map(
            (a) => ({
              filename: a.filename ?? null,
              contentType: a.contentType,
              size: a.size ?? 0,
              contentId: a.contentId ?? null,
            }),
          );

          await db.insert(emailsTable).values({
            mailboxId: mailbox.id,
            fromAddress,
            fromName,
            toAddress,
            subject,
            bodyText,
            bodyHtml,
            rawHeaders,
            size,
            isRead: false,
            hasAttachments: attachments.length > 0,
            attachments,
          });

          logger.info(
            { toAddress, subject, fromAddress },
            "SMTP: email stored",
          );
        }

        callback();
      } catch (err) {
        logger.error({ err }, "SMTP: error processing message");
        callback(err as Error);
      }
    },

  });

  server.on("error", (err: Error) => {
    logger.error({ err }, "SMTP server error");
  });

  return server;
}
