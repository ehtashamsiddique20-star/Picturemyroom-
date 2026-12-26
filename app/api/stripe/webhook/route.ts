import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { getServiceClient } from "../../../guardrails";
import { planFromAmountCents } from "../../../guardrails-core";

export const dynamic = "force-dynamic";

// Stripe webhook. Verifies the signature with STRIPE_WEBHOOK_SECRET from
// Vercel environment variables. The secret never goes in chat or code.
// Checkout carries client_reference_id with the Supabase user id and the
// account email, so Gold and Premium grant designs to the right account.
function verifySignature(payload: string, header: string | null, secret: string): boolean {
  if (!header) return false;
  const parts = Object.fromEntries(
    header.split(",").map((part) => {
      const index = part.indexOf("=");
      return [part.slice(0, index), part.slice(index + 1)];
    })
  );
  const timestamp = Number(parts.t);
  const signature = parts.v1;
  if (!timestamp || !signature) return false;
  if (Math.abs(Date.now() / 1000 - timestamp) > 300) return false;
  const expected = createHmac("sha256", secret)
    .update(`${timestamp}.${payload}`)
    .digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

function amountOf(object: any): number {
  return Number(
    object?.amount_total ||
      object?.items?.data?.[0]?.price?.unit_amount ||
      object?.plan?.amount ||
      object?.lines?.data?.[0]?.amount ||
      0
  );
}

async function upsertSubscription(sb: any, values: Record<string, any>) {
  // Merge with the existing row so a later Stripe event that lacks the
  // account identity never erases the user or email from checkout.
  let existing: any = null;
  const lookups: Array<[string, unknown]> = [
    ["stripe_subscription_id", values.stripe_subscription_id],
    ["user_id", values.user_id],
    ["email", values.email],
    ["stripe_customer_id", values.stripe_customer_id],
  ];
  for (const [column, value] of lookups) {
    if (!value) continue;
    const found = await sb.from("subscriptions").select("*").eq(column, value).maybeSingle();
    if (found.data) { existing = found.data; break; }
  }
  const merged = { ...(existing || {}), ...values };
  for (const key of Object.keys(merged)) {
    if (merged[key] === null && existing?.[key]) merged[key] = existing[key];
  }
  delete merged.id;
  delete merged.created_at;
  const conflict = merged.stripe_subscription_id
    ? "stripe_subscription_id"
    : merged.user_id
      ? "user_id"
      : "email";
  const { error } = await sb.from("subscriptions").upsert(merged, { onConflict: conflict });
  if (error) throw error;
}

export async function POST(req: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const sb = getServiceClient();
  if (!secret || !sb) {
    return NextResponse.json({ error: "Webhook is not configured yet." }, { status: 503 });
  }
  const payload = await req.text();
  if (!verifySignature(payload, req.headers.get("stripe-signature"), secret)) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }
  let event: any;
  try {
    event = JSON.parse(payload);
  } catch {
    return NextResponse.json({ error: "Invalid event." }, { status: 400 });
  }

  const seen = await sb.from("stripe_events").select("id").eq("id", event.id).maybeSingle();
  if (seen.data) return NextResponse.json({ received: true, duplicate: true });

  const object = event?.data?.object || {};
  try {
    if (event.type === "checkout.session.completed") {
      const plan = planFromAmountCents(amountOf(object));
      const email = String(object.customer_details?.email || object.customer_email || "").toLowerCase() || null;
      const userId = typeof object.client_reference_id === "string" ? object.client_reference_id : null;
      if (plan && (userId || email)) {
        await upsertSubscription(sb, {
          user_id: userId,
          email,
          stripe_customer_id: object.customer || null,
          stripe_subscription_id: object.subscription || null,
          plan,
          status: object.payment_status === "paid" ? "active" : String(object.payment_status || "incomplete"),
          price_amount_cents: amountOf(object),
          currency: object.currency || "cad",
          updated_at: new Date().toISOString(),
        });
      }
    } else if (
      event.type === "customer.subscription.created" ||
      event.type === "customer.subscription.updated" ||
      event.type === "customer.subscription.deleted"
    ) {
      const plan = planFromAmountCents(amountOf(object));
      const metadata = object.metadata || {};
      if (plan) {
        await upsertSubscription(sb, {
          user_id: metadata.supabase_user_id || metadata.user_id || null,
          email: metadata.email ? String(metadata.email).toLowerCase() : null,
          stripe_customer_id: object.customer || null,
          stripe_subscription_id: object.id || null,
          plan,
          status: event.type === "customer.subscription.deleted" ? "canceled" : String(object.status || "incomplete"),
          current_period_end: object.current_period_end
            ? new Date(Number(object.current_period_end) * 1000).toISOString()
            : null,
          cancel_at_period_end: Boolean(object.cancel_at_period_end),
          price_amount_cents: amountOf(object),
          currency: object.currency || object.items?.data?.[0]?.price?.currency || "cad",
          updated_at: new Date().toISOString(),
        });
      }
    } else if (event.type === "invoice.paid" || event.type === "invoice.payment_failed") {
      const subscriptionId = object.subscription || object.parent?.subscription_details?.subscription;
      if (subscriptionId) {
        await sb
          .from("subscriptions")
          .update({
            status: event.type === "invoice.paid" ? "active" : "past_due",
            updated_at: new Date().toISOString(),
          })
          .eq("stripe_subscription_id", subscriptionId);
      }
    }
    await sb.from("stripe_events").insert({ id: event.id, type: event.type });
  } catch {
    return NextResponse.json({ error: "Webhook could not be processed." }, { status: 500 });
  }
  return NextResponse.json({ received: true });
}
