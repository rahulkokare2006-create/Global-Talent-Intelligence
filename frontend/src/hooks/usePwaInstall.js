import { useEffect, useState } from "react";

const INSTALLED_STORAGE_KEY = "credentia_pwa_installed";

function detectStandalone() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)")?.matches ||
    window.navigator?.standalone === true ||
    localStorage.getItem(INSTALLED_STORAGE_KEY) === "1"
  );
}

export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(detectStandalone);
  const [showIosTip, setShowIosTip] = useState(false);

  const isIos =
    typeof window !== "undefined" &&
    /iphone|ipad|ipod/i.test(window.navigator.userAgent || "") &&
    !window.MSStream;

  useEffect(() => {
    if (detectStandalone()) {
      setIsInstalled(true);
      return;
    }

    function onBeforeInstallPrompt(e) {
      e.preventDefault();
      setDeferredPrompt(e);
    }

    function onAppInstalled() {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowIosTip(false);
      try {
        localStorage.setItem(INSTALLED_STORAGE_KEY, "1");
      } catch {
        // ignore storage errors
      }
    }

    const media = window.matchMedia?.("(display-mode: standalone)");
    function onDisplayModeChange(e) {
      if (e.matches) onAppInstalled();
    }

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);
    media?.addEventListener?.("change", onDisplayModeChange);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
      media?.removeEventListener?.("change", onDisplayModeChange);
    };
  }, []);

  async function triggerInstall() {
    if (isInstalled) return;
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      if (outcome === "accepted") {
        setIsInstalled(true);
        try {
          localStorage.setItem(INSTALLED_STORAGE_KEY, "1");
        } catch {
          // ignore
        }
      }
      return;
    }
    if (isIos) {
      setShowIosTip((prev) => !prev);
    }
  }

  // Show install button when NOT installed and either browser prompt is ready or iOS Safari
  const canShowInstall = !isInstalled && (Boolean(deferredPrompt) || isIos);

  return {
    canShowInstall,
    isInstalled,
    showIosTip,
    setShowIosTip,
    triggerInstall,
  };
}
