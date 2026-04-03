import { Router, type IRouter } from "express";
import { db, foodAnalysesTable, workoutPlansTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth-middleware.js";

const router: IRouter = Router();

router.get("/history/analyses", requireAuth, async (req, res) => {
  const analyses = await db.query.foodAnalysesTable.findMany({
    where: eq(foodAnalysesTable.userId, req.user!.userId),
    orderBy: [desc(foodAnalysesTable.createdAt)],
    limit: 50,
  });

  res.json(analyses);
});

router.get("/history/workouts", requireAuth, async (req, res) => {
  const workouts = await db.query.workoutPlansTable.findMany({
    where: eq(workoutPlansTable.userId, req.user!.userId),
    orderBy: [desc(workoutPlansTable.createdAt)],
    limit: 20,
  });

  res.json(
    workouts.map((w) => ({
      ...w,
      planData: JSON.parse(w.planData),
    }))
  );
});

export default router;
