/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import { BellRing, BellOff, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const VAPID_PUBLIC_KEY = "BH09QRyUeIsyNFURg2mgnkj2gWR-68gXz-mYhIngvBuAELzU2TMmdt_DpKudCxJVXoebADV-re1CzTMlZYFmYsY";

type PushStatus = "checking" | "ready" | "enabled" | "unsupported" | "denied" | "error";

function decodeApplicationServerKey(value: string): Uint8Array {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  return Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
}

export default function PushNotificationSetup({ audience }: { audience: "shop" | "admin" }) {
  const [status, setStatus] = useState<PushStatus>("checking");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    Promise.resolve().then(async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        if (active) setStatus("unsupported");
        return;
      }
      if (Notification.permission === "denied") {
        if (active) setStatus("denied");
        return;
      }
      const registration = await navigator.serviceWorker.getRegistration("/");
      const subscription = await registration?.pushManager.getSubscription();
      if (subscription && Notification.permission === "granted") {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data: savedSubscription } = await (supabase as any)
            .from("push_subscriptions")
            .select("id")
            .eq("user_id", user.id)
            .eq("endpoint", subscription.endpoint)
            .maybeSingle();
          if (active) setStatus(savedSubscription ? "enabled" : "ready");
          return;
        }
      }
      if (active) setStatus("ready");
    }).catch(() => { if (active) setStatus("ready"); });
    return () => { active = false; };
  }, []);

  async function enableNotifications() {
    setBusy(true);
    setMessage("");
    try {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        setStatus("unsupported");
        return;
      }
      if (!window.isSecureContext) throw new Error("Notifications require the secure Haat Bazaar website.");
      let permission = Notification.permission;
      if (permission !== "granted") permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus(permission === "denied" ? "denied" : "ready");
        setMessage("Please allow notifications in your browser settings to receive new-order alerts.");
        return;
      }

      await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      const registration = await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: decodeApplicationServerKey(VAPID_PUBLIC_KEY) as BufferSource,
        });
      }

      const json = subscription.toJSON();
      const p256dh = json.keys?.p256dh;
      const auth = json.keys?.auth;
      if (!json.endpoint || !p256dh || !auth) throw new Error("This device did not provide a valid push subscription.");

      const supabase = createClient();
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) throw new Error("Please sign in again, then enable order alerts.");
      const { error: saveError } = await (supabase as any).from("push_subscriptions").upsert({
        user_id: user.id,
        endpoint: json.endpoint,
        p256dh,
        auth,
        user_agent: navigator.userAgent,
        updated_at: new Date().toISOString(),
      }, { onConflict: "endpoint" });
      if (saveError) throw saveError;
      setStatus("enabled");
      setMessage("This device is ready to receive new-order notifications.");
    } catch (error) {
      console.error("Haat Bazaar push setup failed:", error);
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Could not enable notifications on this device.");
    } finally {
      setBusy(false);
    }
  }

  async function disableNotifications() {
    setBusy(true);
    setMessage("");
    try {
      const registration = await navigator.serviceWorker.getRegistration("/");
      const subscription = await registration?.pushManager.getSubscription();
      if (subscription) {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (user) await (supabase as any).from("push_subscriptions").delete().eq("user_id", user.id).eq("endpoint", subscription.endpoint);
        await subscription.unsubscribe();
      }
      setStatus("ready");
      setMessage("Order alerts are turned off on this device.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not turn off notifications.");
    } finally {
      setBusy(false);
    }
  }

  const title = audience === "admin" ? "Admin order alerts" : "Shop order alerts";

  return <section className="mt-6 flex flex-col gap-3 rounded-2xl border border-[#d8e2d8] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
    <div className="flex items-start gap-3">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#e8f1e9] text-[#174c38]"><BellRing size={21}/></span>
      <div>
        <h2 className="font-bold text-[#183b2e]">{title}</h2>
        <p className="mt-1 text-sm text-stone-600">Receive a phone notification when a new order arrives, even when Haat Bazaar is closed.</p>
        <p className="mt-2 text-xs text-stone-500">On iPhone/iPad, use the installed Home Screen app (iOS 16.4 or later) to enable push alerts.</p>
        {status === "enabled" && <p className="mt-2 flex items-center gap-1 text-xs font-semibold text-emerald-700"><ShieldCheck size={14}/> Notifications enabled on this device</p>}
        {status === "denied" && <p className="mt-2 text-xs text-amber-700">Notifications are blocked. Allow them in your browser or phone settings, then try again.</p>}
        {status === "unsupported" && <p className="mt-2 text-xs text-amber-700">This browser does not support push notifications. Try Chrome or an up-to-date supported browser.</p>}
        {message && <p className="mt-2 text-xs text-stone-600" role="status">{message}</p>}
      </div>
    </div>
    {status === "enabled" ? <button type="button" onClick={disableNotifications} disabled={busy} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-stone-300 px-4 py-3 text-sm font-semibold text-stone-700 disabled:opacity-60"><BellOff size={16}/> {busy ? "Please wait…" : "Turn off on this device"}</button> : <button type="button" onClick={enableNotifications} disabled={busy || status === "checking" || status === "unsupported"} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#174c38] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"><BellRing size={16}/> {busy ? "Enabling…" : "Enable order alerts"}</button>}
  </section>;
}
