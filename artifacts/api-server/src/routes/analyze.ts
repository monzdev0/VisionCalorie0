import { Router, type IRouter } from "express";
import { db, usersTable, foodAnalysesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { openai } from "../lib/openai.js";
import { optionalAuth } from "../middlewares/auth-middleware.js";

const router: IRouter = Router();

const FREE_TIER_LIMIT = 3;
const LIMITED_TIER_LIMIT = 20;

const SYSTEM_PROMPT = `You are a food nutrition analysis expert. The user will send you an image of food.
Your task is to analyze the food in the image and return ONLY a JSON object with the following fields:
- dishName: string (estimated dish name in Portuguese)
- calories: number (estimated total kcal)
- protein: number (estimated protein in grams)
- carbs: number (estimated carbohydrates in grams)
- fat: number (estimated fat in grams)
- confidence: string (either "alta", "media", or "baixa" based on how clear the food is)

IMPORTANT: Return ONLY valid JSON. No markdown, no code blocks, no explanations. Just the raw JSON object.
If no food is detected, return: {"dishName": "Nenhum alimento detectado", "calories": 0, "protein": 0, "carbs": 0, "fat": 0, "confidence": "baixa"}`;

router.post("/analyze", optionalAuth, async (req, res) => {
  const { imageBase64, sessionId } = req.body;

  if (!imageBase64) {
    res.status(400).json({ error: "imageBase64 is required", code: "MISSING_FIELDS" });
    return;
  }

  let user: typeof usersTable.$inferSelect | undefined;

  if (req.user) {
    user = await db.query.usersTable.findFirst({
      where: eq(usersTable.id, req.user.userId),
    });
  }

  if (!user && sessionId) {
    user = await db.query.usersTable.findFirst({
      where: eq(usersTable.sessionId, sessionId),
    });

    if (!user) {
      const [created] = await db
        .insert(usersTable)
        .values({ sessionId, tier: "free", analysisCount: 0, monthlyAnalysisCount: 0 })
        .returning();
      user = created;
    }
  }

  if (!user) {
    res.status(400).json({ error: "sessionId or auth token required", code: "MISSING_SESSION" });
    return;
  }

  const isUnlimited = user.tier === "unlimited" || user.role === "ceo";

  if (!isUnlimited) {
    if (user.tier === "free" && user.analysisCount >= FREE_TIER_LIMIT) {
      res.status(402).json({ error: "Free trial limit reached. Please upgrade to continue.", code: "LIMIT_REACHED" });
      return;
    }

    if (user.tier === "limited") {
      const now = new Date();
      if (user.monthlyResetAt) {
        const resetAt = new Date(user.monthlyResetAt);
        if (now.getMonth() !== resetAt.getMonth() || now.getFullYear() !== resetAt.getFullYear()) {
          await db.update(usersTable).set({ monthlyAnalysisCount: 0, monthlyResetAt: now }).where(eq(usersTable.id, user.id));
          user.monthlyAnalysisCount = 0;
        }
      }
      if (user.monthlyAnalysisCount >= LIMITED_TIER_LIMIT) {
        res.status(402).json({ error: "Monthly analysis limit reached. Please upgrade to the unlimited plan.", code: "MONTHLY_LIMIT_REACHED" });
        return;
      }
    }
  }

  const imageUrl = imageBase64.startsWith("data:") ? imageBase64 : `data:image/jpeg;base64,${imageBase64}`;

  const response = await openai.chat.completions.create({
    model: "gpt-5.2",
    max_completion_tokens: 8192,
    messages: [
      {
        role: "system",
        content: SYSTEM_PROMPT,
      },
      {
        role: "user",
        content: [
          {
            type: "image_url",
            image_url: { url: imageUrl, detail: "low" },
          },
          {
            type: "text",
            text: "Analyze this food image and return the nutrition information as JSON.",
          },
        ],
      },
    ],
  });

  const content = response.choices[0]?.message?.content ?? "{}";

  let parsed;
  try {
    const cleaned = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    parsed = JSON.parse(cleaned);
  } catch {
    res.status(500).json({ error: "Failed to parse AI response", code: "PARSE_ERROR" });
    return;
  }

  const result = {
    dishName: parsed.dishName ?? "Prato não identificado",
    calories: Math.round(parsed.calories ?? 0),
    protein: parseFloat((parsed.protein ?? 0).toFixed(1)),
    carbs: parseFloat((parsed.carbs ?? 0).toFixed(1)),
    fat: parseFloat((parsed.fat ?? 0).toFixed(1)),
    confidence: parsed.confidence ?? "baixa",
  };

  const [updated] = await db
    .update(usersTable)
    .set({
      analysisCount: user.analysisCount + 1,
      monthlyAnalysisCount: user.monthlyAnalysisCount + 1,
      monthlyResetAt: user.monthlyResetAt ?? new Date(),
    })
    .where(eq(usersTable.id, user.id))
    .returning();

  if (req.user) {
    await db.insert(foodAnalysesTable).values({
      userId: user.id,
      dishName: result.dishName,
      calories: result.calories,
      protein: result.protein,
      carbs: result.carbs,
      fat: result.fat,
      confidence: result.confidence,
    });
  }

  const newCount = updated?.analysisCount ?? user.analysisCount + 1;
  const analysisLimit = isUnlimited ? null : user.tier === "free" ? FREE_TIER_LIMIT : LIMITED_TIER_LIMIT;

  res.json({
    ...result,
    analysisCount: newCount,
    analysisLimit,
  });
});

export default router;
