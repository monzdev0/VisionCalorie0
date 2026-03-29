import { Router, type IRouter } from "express";
import healthRouter from "./health";
import usersRouter from "./users";
import analyzeRouter from "./analyze";
import fitnessRouter from "./fitness";
import paymentsRouter from "./payments";

const router: IRouter = Router();

router.use(healthRouter);
router.use(usersRouter);
router.use(analyzeRouter);
router.use(fitnessRouter);
router.use(paymentsRouter);

export default router;
