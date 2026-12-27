// BORRADOR - sin desplegar ni probar. Requiere revisión antes de producción.
// Secretos SOLO en el servidor (supabase secrets set STRIPE_SECRET_KEY=... STRIPE_WEBHOOK_SECRET=...).
// Nunca pongas claves de Stripe en la app ni en GitHub.
import Stripe from "https://esm.sh/stripe@14?target=deno";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!, { apiVersion: "2024-06-20" });
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

Deno.serve(async (req) => {
  const sig = req.headers.get("stripe-signature");
  if (!sig) return new Response("sin firma", { status: 400 });
  const body = await req.text();
  let ev: Stripe.Event;
  try {
    ev = await stripe.webhooks.constructEventAsync(body, sig, Deno.env.get("STRIPE_WEBHOOK_SECRET")!);
  } catch (_) {
    return new Response("firma no válida", { status: 400 });
  }
  const setPlan = async (userId: string | undefined, plan: "free" | "pro", until?: number) => {
    if (!userId) return;
    await admin.from("profiles").update({ plan, plan_until: until ? new Date(until * 1000).toISOString() : null }).eq("id", userId);
  };
  if (ev.type === "checkout.session.completed") {
    const s = ev.data.object as Stripe.Checkout.Session;
    await setPlan(s.client_reference_id ?? undefined, "pro");
  } else if (ev.type === "customer.subscription.updated" || ev.type === "customer.subscription.deleted") {
    const sub = ev.data.object as Stripe.Subscription;
    const uid = (sub.metadata as Record<string, string>)?.user_id;
    const active = ["active", "trialing"].includes(sub.status) && ev.type !== "customer.subscription.deleted";
    await setPlan(uid, active ? "pro" : "free", sub.current_period_end);
  }
  return new Response("ok");
});
