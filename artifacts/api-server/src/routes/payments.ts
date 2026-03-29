import { Router, type IRouter } from "express";
import Stripe from "stripe";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
const stripeWebhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

const PRICES = {
  limited: {
    amount: 3990,
    name: "Plano Limitado - 20 análises/mês",
    tier: "limited",
  },
  unlimited: {
    amount: 5990,
    name: "Plano Ilimitado - Análises ilimitadas",
    tier: "unlimited",
  },
};

router.post("/payments/create-checkout", async (req, res) => {
  const { plan, sessionId, successUrl, cancelUrl } = req.body;

  if (!plan || !sessionId || !successUrl || !cancelUrl) {
    res.status(400).json({ error: "plan, sessionId, successUrl, cancelUrl are required" });
    return;
  }

  if (!stripeSecretKey) {
    res.status(503).json({ error: "Payment processing not configured" });
    return;
  }

  const stripe = new Stripe(stripeSecretKey);
  const planConfig = PRICES[plan as keyof typeof PRICES];

  if (!planConfig) {
    res.status(400).json({ error: "Invalid plan" });
    return;
  }

  const user = await db.query.usersTable.findFirst({ where: eq(usersTable.sessionId, sessionId) });

  let customerId: string | undefined;

  if (user?.stripeCustomerId) {
    customerId = user.stripeCustomerId;
  } else {
    const customer = await stripe.customers.create({
      metadata: { sessionId },
    });
    customerId = customer.id;

    if (user) {
      await db.update(usersTable).set({ stripeCustomerId: customerId }).where(eq(usersTable.id, user.id));
    }
  }

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    payment_method_types: ["card"],
    mode: "subscription",
    line_items: [
      {
        price_data: {
          currency: "brl",
          product_data: { name: planConfig.name },
          unit_amount: planConfig.amount,
          recurring: { interval: "month" },
        },
        quantity: 1,
      },
    ],
    success_url: `${successUrl}?success=true&plan=${plan}`,
    cancel_url: cancelUrl,
    metadata: { sessionId, plan: planConfig.tier },
  });

  res.json({ url: session.url });
});

router.post("/payments/webhook", async (req, res) => {
  const sig = req.headers["stripe-signature"] as string;

  if (!stripeSecretKey) {
    res.status(503).json({ status: "not configured" });
    return;
  }

  const stripe = new Stripe(stripeSecretKey);

  let event: Stripe.Event;

  try {
    if (stripeWebhookSecret && sig) {
      event = stripe.webhooks.constructEvent(req.body, sig, stripeWebhookSecret);
    } else {
      event = req.body as Stripe.Event;
    }
  } catch (err) {
    res.status(400).json({ error: "Webhook signature verification failed" });
    return;
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const sessionId = session.metadata?.sessionId;
    const plan = session.metadata?.plan;
    const subscriptionId = session.subscription as string;

    if (sessionId && plan) {
      await db
        .update(usersTable)
        .set({
          tier: plan,
          stripeSubscriptionId: subscriptionId,
          monthlyAnalysisCount: 0,
          monthlyResetAt: new Date(),
        })
        .where(eq(usersTable.sessionId, sessionId));
    }
  }

  if (event.type === "customer.subscription.deleted" || event.type === "customer.subscription.updated") {
    const subscription = event.data.object as Stripe.Subscription;
    const status = subscription.status;

    if (status === "canceled" || status === "unpaid" || status === "past_due") {
      const customer = await stripe.customers.retrieve(subscription.customer as string) as Stripe.Customer;
      const sessionId = customer.metadata?.sessionId;

      if (sessionId) {
        await db
          .update(usersTable)
          .set({ tier: "free" })
          .where(eq(usersTable.sessionId, sessionId));
      }
    }
  }

  res.json({ status: "ok" });
});

export default router;
