"use client";

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

export default function PwaRegister() {
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);
  const [show, setShow] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    let serviceWorkerReady = false;
    let pendingPrompt: InstallPromptEvent | null = null;
    let reloadedForUpdate = false;
    const hadController = "serviceWorker" in navigator && Boolean(navigator.serviceWorker.controller);
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

    const revealInstallHelp = () => {
      if (cancelled || standalone || sessionStorage.getItem("haat-install-dismissed")) return;
      setIos(isIos);
      setShow(true);
    };

    const onPrompt = (event: Event) => {
      event.preventDefault();
      pendingPrompt = event as InstallPromptEvent;
      if (serviceWorkerReady) setInstallEvent(pendingPrompt);
    };
    const onInstalled = () => { setShow(false); setInstallEvent(null); };
    const onControllerChange = () => {
      // If an installed app receives a new worker, reload once so it never
      // mixes HTML from one release with cached JavaScript from another.
      if (hadController && !reloadedForUpdate && navigator.serviceWorker.controller) {
        reloadedForUpdate = true;
        window.location.reload();
      }
    };

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);
      // Service-worker registration is deliberately non-blocking: the marketplace
      // must render normally even if browser storage or worker setup is unavailable.
      void navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" })
        .then((registration) => registration.update().catch(() => undefined))
        .then(() => navigator.serviceWorker.ready)
        .then(() => {
          serviceWorkerReady = true;
          if (pendingPrompt) setInstallEvent(pendingPrompt);
        })
        .catch((error: unknown) => console.error("Haat Bazaar service worker could not become ready:", error));
    }

    if (!standalone && !sessionStorage.getItem("haat-install-dismissed")) {
      timer = window.setTimeout(revealInstallHelp, 1800);
    }

    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      if ("serviceWorker" in navigator) navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
    };
  }, []);

  async function install() {
    if (!installEvent) return;
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    if (choice.outcome === "accepted") setShow(false);
    setInstallEvent(null);
  }

  if (!show) return null;
  return <aside className="fixed bottom-4 left-4 right-4 z-[100] mx-auto flex max-w-lg items-center gap-3 rounded-2xl border border-[#d8e2d8] bg-white p-4 shadow-2xl" role="dialog" aria-label="Install Haat Bazaar">
    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#174c38] text-sm font-bold text-white">हात</span>
    <div className="min-w-0 flex-1"><b className="block text-sm text-[#183b2e]">Install Haat Bazaar</b><p className="mt-1 text-xs text-stone-600">{ios ? "Tap Share, then “Add to Home Screen” to install the app." : "Add the app to your home screen for faster shopping and order updates."}</p></div>
    {installEvent && <button onClick={install} className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#174c38] px-3 py-2 text-xs font-semibold text-white"><Download size={14}/> Install</button>}
    <button onClick={() => { setShow(false); sessionStorage.setItem("haat-install-dismissed", "1"); }} aria-label="Dismiss install prompt" className="rounded-full p-1 text-stone-500"><X size={18}/></button>
  </aside>;
}
