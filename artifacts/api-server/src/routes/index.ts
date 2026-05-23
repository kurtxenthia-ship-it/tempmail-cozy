import { Router, type IRouter } from "express";
import healthRouter from "./health";
import mailboxRouter from "./mailbox";
import messagesRouter from "./messages";

const router: IRouter = Router();

router.use(healthRouter);
router.use(mailboxRouter);
router.use(messagesRouter);

export default router;
