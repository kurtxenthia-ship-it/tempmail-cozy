import app from "./app";
import { logger } from "./lib/logger";
import { createSmtpServer } from "./lib/smtp";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

// HTTP server
app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "HTTP server listening");
});

// SMTP server
const smtpPort = Number(process.env["SMTP_PORT"] ?? 2525);
const smtpServer = createSmtpServer();

smtpServer.listen(smtpPort, () => {
  logger.info({ smtpPort }, "SMTP server listening");
});

smtpServer.on("error", (err) => {
  logger.error({ err }, "SMTP server fatal error");
});
