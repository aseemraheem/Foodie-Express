'use client';

import React, { useEffect, useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PwaInstaller() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', () => setInstalled(true));
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (installed || dismissed || !deferred) return null;

  const handleInstall = async () => {
    await deferred.prompt();
    const res = await deferred.userChoice;
    if (res.outcome === 'accepted') setInstalled(true);
    setDeferred(null);
  };

  return (
    <div className="fixed bottom-[76px] left-3 right-3 z-40 flex items-center justify-between gap-2 rounded-2xl bg-ink-950 px-3.5 py-2.5 text-white shadow-xl sm:left-auto sm:right-6 sm:w-auto md:bottom-6">
      <button
        type="button"
        onClick={handleInstall}
        className="flex flex-1 items-center gap-2 text-left text-xs font-extrabold"
      >
        <Smartphone className="h-4 w-4 shrink-0 text-brand-400" />
        <span>Install Foodie Express App</span>
        <Download className="h-3.5 w-3.5 shrink-0 text-brand-300" />
      </button>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="rounded-lg p-1 text-gray-400 hover:bg-white/10 hover:text-white"
        aria-label="Dismiss install banner"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
