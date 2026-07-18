import { Router } from "express";
import { requireAuth } from "../../../lib/auth/middleware";
import { supabaseAdmin } from "../../../lib/supabase/admin";
import Stripe from "stripe";

const router = Router();
router.use(requireAuth);

let stripeClient: Stripe | null = null;
function getStripe(): Stripe {
  if (!stripeClient) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error("STRIPE_SECRET_KEY is missing");
    stripeClient = new Stripe(key, { apiVersion: "2024-06-20" as any });
  }
  return stripeClient;
}

const PLANS = {
  starter: { amount: 4900, name: "Starter Plan" },
  professional: { amount: 14900, name: "Professional Plan" },
  enterprise: { amount: 39900, name: "Enterprise Plan" }
};

router.post("/checkout", async (req: any, res: any): Promise<void> => {
  try {
    const stripe = getStripe();
    const clinicId = req.user.clinic_id;
    const { plan, interval } = req.body;

    const planConfig = PLANS[plan as keyof typeof PLANS] || PLANS.professional;
    const amount = interval === 'year' ? planConfig.amount * 10 : planConfig.amount;

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: planConfig.name,
              description: `DentalFlow ${planConfig.name} (${interval})`,
            },
            unit_amount: amount,
            recurring: {
              interval: interval as "month" | "year",
            },
          },
          quantity: 1,
        },
      ],
      mode: "subscription",
      success_url: `${req.headers.origin}/dashboard/billing?success=true`,
      cancel_url: `${req.headers.origin}/dashboard/billing?canceled=true`,
      client_reference_id: clinicId,
      subscription_data: {
        trial_period_days: 14,
      }
    });

    res.json({ url: session.url });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/portal", async (req: any, res: any): Promise<void> => {
  try {
    const stripe = getStripe();
    const clinicId = req.user.clinic_id;

    const { data: sub } = await supabaseAdmin
      .from("subscriptions")
      .select("stripe_customer_id")
      .eq("clinic_id", clinicId)
      .single();

    if (!sub?.stripe_customer_id) {
      res.status(400).json({ error: "No active subscription found to manage." });
      return;
    }

    const session = await stripe.billingPortal.sessions.create({
      customer: sub.stripe_customer_id,
      return_url: `${req.headers.origin}/dashboard/billing`,
    });

    res.json({ url: session.url });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
