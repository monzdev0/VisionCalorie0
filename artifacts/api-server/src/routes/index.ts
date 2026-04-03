import { Router, type IRouter } from "express";
import healthRouter from "./health";
import usersRouter from "./users";
import analyzeRouter from "./analyze";
import fitnessRouter from "./fitness";
import paymentsRouter from "./payments";
import authRouter from "./auth";
import historyRouter from "./history";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(usersRouter);
router.use(analyzeRouter);
router.use(fitnessRouter);
router.use(paymentsRouter);
router.use(historyRouter);
router.use(adminRouter);

export default router;
