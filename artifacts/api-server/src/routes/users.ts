import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/users/me", async (req, res) => {
  const sessionId = req.query.sessionId as string;

  if (!sessionId) {
    res.status(400).json({ error: "sessionId is required" });
    return;
  }

  let user = await db.query.usersTable.findFirst({
    where: eq(usersTable.sessionId, sessionId),
  });

  if (!user) {
    const [created] = await db
      .insert(usersTable)
      .values({ sessionId, tier: "free", analysisCount: 0, monthlyAnalysisCount: 0 })
      .returning();
    user = created;
  }

  if (!user) {
    res.status(500).json({ error: "Failed to create user" });
    return;
  }

  const now = new Date();
  if (user.tier !== "free" && user.monthlyResetAt) {
    const resetAt = new Date(user.monthlyResetAt);
    if (now.getMonth() !== resetAt.getMonth() || now.getFullYear() !== resetAt.getFullYear()) {
      const [updated] = await db
        .update(usersTable)
        .set({ monthlyAnalysisCount: 0, monthlyResetAt: now })
        .where(eq(usersTable.id, user.id))
        .returning();
      user = updated ?? user;
    }
  }

  res.json({
    id: user.id,
    sessionId: user.sessionId,
    tier: user.tier,
    analysisCount: user.analysisCount,
    monthlyAnalysisCount: user.monthlyAnalysisCount,
    stripeCustomerId: user.stripeCustomerId,
    stripeSubscriptionId: user.stripeSubscriptionId,
    createdAt: user.createdAt?.toISOString(),
  });
});

export default router;
