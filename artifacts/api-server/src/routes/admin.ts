import { Router, type IRouter } from "express";
import { db, usersTable, foodAnalysesTable, workoutPlansTable } from "@workspace/db";
import { eq, ne, count, sum, gte, and } from "drizzle-orm";
import { requireCeo } from "../middlewares/auth-middleware.js";

const router: IRouter = Router();

const PLAN_PRICES: Record<string, number> = {
  limited: 39.90,
  unlimited: 59.90,
};

router.get("/admin/dashboard", requireCeo, async (req, res) => {
  const allUsers = await db.select().from(usersTable);

  const totalUsers = allUsers.length;

  const paidUsers = allUsers.filter((u) => u.tier !== "free");
  const limitedUsers = allUsers.filter((u) => u.tier === "limited");
  const unlimitedUsers = allUsers.filter((u) => u.tier === "unlimited" && u.email !== "kaualucasrodrigues440@gmail.com");

  const monthlyRevenue =
    limitedUsers.length * 39.90 +
    unlimitedUsers.length * 59.90;

  const pendingUsers = allUsers.filter(
    (u) => u.stripeCustomerId && u.tier === "free"
  );

  const now = new Date();
  const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [analysesThisMonth] = await db
    .select({ total: count() })
    .from(foodAnalysesTable)
    .where(gte(foodAnalysesTable.createdAt, firstOfMonth));

  const [workoutsThisMonth] = await db
    .select({ total: count() })
    .from(workoutPlansTable)
    .where(gte(workoutPlansTable.createdAt, firstOfMonth));

  res.json({
    overview: {
      totalUsers,
      totalPaid: paidUsers.length,
      totalFree: allUsers.filter((u) => u.tier === "free").length,
      monthlyRevenue: monthlyRevenue.toFixed(2),
      analysesThisMonth: analysesThisMonth?.total ?? 0,
      workoutsThisMonth: workoutsThisMonth?.total ?? 0,
    },
    subscribers: paidUsers
      .filter((u) => u.email !== "kaualucasrodrigues440@gmail.com")
      .map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        tier: u.tier,
        price: PLAN_PRICES[u.tier] ?? 0,
        status: "ativo",
        stripeSubscriptionId: u.stripeSubscriptionId,
        createdAt: u.createdAt?.toISOString(),
      })),
    pending: pendingUsers.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      tier: u.tier,
      status: "pendente",
      stripeCustomerId: u.stripeCustomerId,
      createdAt: u.createdAt?.toISOString(),
    })),
  });
});

export default router;
