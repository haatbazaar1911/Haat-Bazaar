"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BellRing, PackageCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type OrderSnapshot = { id: string; status: string };
type CheckoutSnapshot = { id: string; status: string; orders: OrderSnapshot[] };

const labels: Record<string, string> = {
  pending: "Order received", accepted: "Accepted by shop", rejected: "Rejected",
  packing: "Being packed", packed: "Packed", assigned: "Delivery assigned",
  picked_up: "Picked up", out_for_delivery: "Out for delivery",
  delivered: "Delivered", cancelled: "Cancelled",
};

export default function CustomerOrderTracker({ customerId }: { customerId: string | null }) {
  const [latest, setLatest] = useState<CheckoutSnapshot | null>(null);

  const refresh = useCallback(async () => {
    if (!customerId) return;
    const supabase = createClient();
    const { data, error } = await (supabase as any)
      .from("checkouts")
      .select("id,status,orders(id,status)")
      .eq("customer_id", customerId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!error && data) {
      const orders = Array.isArray(data.orders) ? data.orders : [];
      setLatest({ id: String(data.id), status: String(data.status ?? "pending"), orders });
    }
  }, [customerId]);

  useEffect(() => {
    if (!customerId) return;
    const supabase = createClient();
    void Promise.resolve().then(() => refresh());
    const channel = supabase.channel("customer-order-tracker-" + customerId)
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => { void refresh(); })
      .subscribe();
    const onPlaced = () => { void refresh(); };
    window.addEventListener("haat-bazaar-order-placed", onPlaced);
    return () => {
      window.removeEventListener("haat-bazaar-order-placed", onPlaced);
      void supabase.removeChannel(channel);
    };
  }, [customerId, refresh]);

  if (!customerId || !latest) return null;
  const statuses = latest.orders.map((order) => order.status).filter(Boolean);
  const status = statuses.length
    ? statuses.every((value) => value === statuses[0]) ? statuses[0] : "processing"
    : latest.status;
  const label = labels[status] ?? (status === "processing" ? "Shop updates in progress" : status.replaceAll("_", " "));

  return (
    <Link href="/orders" className="fixed bottom-5 right-4 z-[70] flex max-w-[calc(100vw-32px)] items-center gap-3 rounded-2xl border border-emerald-200 bg-white px-4 py-3 text-left shadow-xl transition hover:-translate-y-0.5 sm:bottom-6 sm:right-6" aria-label="Open latest order status">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-800"><PackageCheck size={21}/></span>
      <span className="min-w-0">
        <span className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-stone-500"><BellRing size={12}/> Your latest order</span>
        <span className="block truncate text-sm font-bold text-[#174c38]">{label}</span>
        <span className="block text-[11px] text-stone-500">Tap to view order details and updates</span>
      </span>
    </Link>
  );
}
