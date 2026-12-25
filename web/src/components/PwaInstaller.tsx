'use client';

import React, { useEffect, useState } from 'react';
import { Download, Smartphone } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PwaInstaller() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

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

  if (installed || !deferred) return null;

  const handleInstall = async () => {
    await deferred.prompt();
    const res = await deferred.userChoice;
    if (res.outcome === 'accepted') setInstalled(true);
    setDeferred(null);
  };

  return (
    <button
      type="button"
      onClick={handleInstall}
      className="fixed bottom-20 left-4 z-40 inline-flex items-center gap-2 rounded-full bg-brand-500 px-4 py-2.5 text-xs font-extrabold text-white shadow-pink transition hover:bg-brand-600 md:bottom-6"
    >
      <Smartphone className="h-4 w-4" />
      <span>Install Mobile App</span>
      <Download className="h-3.5 w-3.5" />
    </button>
  );
}
