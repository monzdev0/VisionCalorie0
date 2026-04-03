import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { signToken, CEO_EMAIL } from "../lib/auth.js";
import { requireAuth } from "../middlewares/auth-middleware.js";
import { randomUUID } from "crypto";

const router: IRouter = Router();

router.post("/auth/register", async (req, res) => {
  const { email, password, name } = req.body;

  if (!email || !password || !name) {
    res.status(400).json({ error: "Nome, email e senha são obrigatórios", code: "MISSING_FIELDS" });
    return;
  }

  if (password.length < 6) {
    res.status(400).json({ error: "A senha deve ter pelo menos 6 caracteres", code: "WEAK_PASSWORD" });
    return;
  }

  const existing = await db.query.usersTable.findFirst({
    where: eq(usersTable.email, email.toLowerCase().trim()),
  });

  if (existing) {
    res.status(409).json({ error: "Este email já está cadastrado", code: "EMAIL_IN_USE" });
    return;
  }

  const isCeo = email.toLowerCase().trim() === CEO_EMAIL;
  const passwordHash = await bcrypt.hash(password, 12);
  const sessionId = randomUUID();

  const [user] = await db
    .insert(usersTable)
    .values({
      sessionId,
      email: email.toLowerCase().trim(),
      passwordHash,
      name: name.trim(),
      role: isCeo ? "ceo" : "user",
      tier: isCeo ? "unlimited" : "free",
      analysisCount: 0,
      monthlyAnalysisCount: 0,
    })
    .returning();

  if (!user) {
    res.status(500).json({ error: "Erro ao criar conta", code: "SERVER_ERROR" });
    return;
  }

  const token = signToken({ userId: user.id, email: user.email!, role: user.role });

  res.status(201).json({
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      tier: user.tier,
      sessionId: user.sessionId,
      analysisCount: user.analysisCount,
    },
  });
});

router.post("/auth/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ error: "Email e senha são obrigatórios", code: "MISSING_FIELDS" });
    return;
  }

  const user = await db.query.usersTable.findFirst({
    where: eq(usersTable.email, email.toLowerCase().trim()),
  });

  if (!user || !user.passwordHash) {
    res.status(401).json({ error: "Email ou senha incorretos", code: "INVALID_CREDENTIALS" });
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Email ou senha incorretos", code: "INVALID_CREDENTIALS" });
    return;
  }

  const token = signToken({ userId: user.id, email: user.email!, role: user.role });

  res.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      tier: user.tier,
      sessionId: user.sessionId,
      analysisCount: user.analysisCount,
      monthlyAnalysisCount: user.monthlyAnalysisCount,
    },
  });
});

router.get("/auth/me", requireAuth, async (req, res) => {
  const user = await db.query.usersTable.findFirst({
    where: eq(usersTable.id, req.user!.userId),
  });

  if (!user) {
    res.status(404).json({ error: "Usuário não encontrado", code: "NOT_FOUND" });
    return;
  }

  res.json({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    tier: user.tier,
    sessionId: user.sessionId,
    analysisCount: user.analysisCount,
    monthlyAnalysisCount: user.monthlyAnalysisCount,
    stripeCustomerId: user.stripeCustomerId,
    stripeSubscriptionId: user.stripeSubscriptionId,
  });
});

export default router;
