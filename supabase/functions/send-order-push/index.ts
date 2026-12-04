/* eslint-disable no-undef */
import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import webpush from "npm:web-push@3.6.7";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SUPABASE_SECRET_KEY") ?? "";
const VAPID_PUBLIC_KEY = "BH09QRyUeIsyNFURg2mgnkj2gWR-68gXz-mYhIngvBuAELzU2TMmdt_DpKudCxJVXoebADV-re1CzTMlZYFmYsY";
const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });

Deno.serve(async (request: Request) => {
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) return Response.json({ error: "Push service is not configured." }, { status: 500 });

  try {
    const { data: runtimeSecrets, error: secretsError } = await supabase.rpc("get_order_push_runtime_secrets");
    if (secretsError || !runtimeSecrets?.haat_push_hook_secret || !runtimeSecrets?.haat_push_vapid_private) {
      console.error("Push runtime secrets are unavailable:", secretsError?.message);
      return Response.json({ error: "Push service is not configured." }, { status: 503 });
    }
    if (request.headers.get("x-haat-push-secret") !== runtimeSecrets.haat_push_hook_secret) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const orderId = typeof body.order_id === "string" ? body.order_id : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(orderId)) {
      return Response.json({ error: "A valid order_id is required." }, { status: 400 });
    }

    const { data: order, error: orderError } = await supabase
      .from("orders").select("id,shop_id,subtotal").eq("id", orderId).maybeSingle();
    if (orderError || !order) return Response.json({ error: "Order not found." }, { status: 404 });

    const [shopResult, memberResult, adminResult] = await Promise.all([
      supabase.from("shops").select("name").eq("id", order.shop_id).maybeSingle(),
      supabase.from("shop_members").select("user_id").eq("shop_id", order.shop_id),
      supabase.from("profiles").select("id").eq("role", "admin"),
    ]);
    if (memberResult.error || adminResult.error) {
      console.error("Could not resolve order notification recipients:", memberResult.error?.message ?? adminResult.error?.message);
      return Response.json({ error: "Could not resolve notification recipients." }, { status: 500 });
    }

    const recipients = new Map<string, "shop" | "admin">();
    for (const member of memberResult.data ?? []) recipients.set(member.user_id, "shop");
    for (const admin of adminResult.data ?? []) recipients.set(admin.id, "admin");
    const userIds = [...recipients.keys()];
    if (!userIds.length) return Response.json({ sent: 0, reason: "No registered recipients." });

    const { data: subscriptions, error: subscriptionError } = await supabase
      .from("push_subscriptions")
      .select("id,user_id,endpoint,p256dh,auth")
      .in("user_id", userIds);
    if (subscriptionError) {
      console.error("Could not load push subscriptions:", subscriptionError.message);
      return Response.json({ error: "Could not load push subscriptions." }, { status: 500 });
    }
    if (!subscriptions?.length) return Response.json({ sent: 0, reason: "Recipients have not enabled alerts on a device yet." });

    webpush.setVapidDetails("mailto:vinu.singh1911@gmail.com", VAPID_PUBLIC_KEY, runtimeSecrets.haat_push_vapid_private);
    const shortOrderId = String(order.id).slice(0, 8).toUpperCase();
    const shopName = shopResult.data?.name ?? "your shop";
    const amount = Number(order.subtotal ?? 0).toFixed(2);

    const outcomes = await Promise.allSettled(subscriptions.map(async (subscription) => {
      const audience = recipients.get(subscription.user_id) ?? "shop";
      const notification = {
        title: audience === "admin" ? "New order placed — Haat Bazaar" : "New order received — Haat Bazaar",
        body: audience === "admin"
          ? `Order #${shortOrderId} at ${shopName} · ₹${amount}`
          : `Order #${shortOrderId} · ₹${amount}`,
        url: audience === "admin" ? "/admin" : "/shop",
        tag: `haat-bazaar-order-${order.id}`,
        orderId: order.id,
      };
      try {
        await webpush.sendNotification({
          endpoint: subscription.endpoint,
          keys: { p256dh: subscription.p256dh, auth: subscription.auth },
        }, JSON.stringify(notification), { TTL: 60, urgency: "high" });
        return "sent";
      } catch (error) {
        const statusCode = (error as { statusCode?: number })?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          await supabase.from("push_subscriptions").delete().eq("id", subscription.id);
          return "expired";
        }
        console.error("A push notification could not be delivered:", statusCode ?? "unknown status");
        return "failed";
      }
    }));

    const sent = outcomes.filter((result) => result.status === "fulfilled" && result.value === "sent").length;
    const expired = outcomes.filter((result) => result.status === "fulfilled" && result.value === "expired").length;
    const failed = outcomes.length - sent - expired;
    return Response.json({ sent, expired, failed });
  } catch (error) {
    console.error("Order push handler failed:", error);
    return Response.json({ error: "Could not send order notifications." }, { status: 500 });
  }
});
