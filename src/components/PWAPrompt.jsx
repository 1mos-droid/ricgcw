import { useState, useEffect, useCallback } from 'react';
import { Button, IconButton } from '@mui/material';
import { DownloadCloud, RefreshCw, Wifi, X } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import './content/content.css';

/** Compact toasts for offline-ready, update-available and install prompts. */
export default function PWAPrompt() {
  const [installPromptEvent, setInstallPromptEvent] = useState(null);
  const [showInstall, setShowInstall] = useState(false);
  const [isInstalled, setIsInstalled] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  });

  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisterError(error) {
      console.error('SW registration error', error);
    },
  });

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleBeforeInstall = (e) => {
      // Not prevented: the browser's native prompt can still show.
      setInstallPromptEvent(e);
      setShowInstall(true);
    };
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setShowInstall(false);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  // The "ready offline" note clears itself.
  useEffect(() => {
    if (!offlineReady) return undefined;
    const timer = setTimeout(() => setOfflineReady(false), 4000);
    return () => clearTimeout(timer);
  }, [offlineReady, setOfflineReady]);

  const handleInstall = useCallback(async () => {
    if (!installPromptEvent) return;
    await installPromptEvent.prompt();
    const { outcome } = await installPromptEvent.userChoice;
    if (outcome === 'accepted') setShowInstall(false);
    setInstallPromptEvent(null);
  }, [installPromptEvent]);

  const close = useCallback(() => {
    setShowInstall(false);
    setOfflineReady(false);
    setNeedRefresh(false);
  }, [setOfflineReady, setNeedRefresh]);

  const handleReload = useCallback(() => {
    if (updateServiceWorker) updateServiceWorker(true);
  }, [updateServiceWorker]);

  if (isInstalled) return null;

  let toast = null;
  if (needRefresh) {
    toast = {
      icon: RefreshCw, title: 'Update available', text: 'A new version is ready. Reload to get the latest.',
      actions: (<><Button size="small" onClick={close}>Later</Button><Button size="small" variant="contained" onClick={handleReload}>Reload</Button></>),
    };
  } else if (offlineReady) {
    toast = { icon: Wifi, tone: 'success', title: 'Ready offline', text: 'RICGCW is saved on this device.' };
  } else if (showInstall) {
    toast = {
      icon: DownloadCloud, title: 'Install RICGCW', text: 'Add it to your home screen for quick access.',
      actions: (<><Button size="small" onClick={close}>Not now</Button><Button size="small" variant="contained" onClick={handleInstall}>Install</Button></>),
    };
  }
  if (!toast) return null;

  const Icon = toast.icon;
  return (
    <aside className="ct-toast" data-side="right" role="status" aria-live="polite">
      <div className="ct-toast-head">
        <span className="ct-toast-icon" data-tone={toast.tone} aria-hidden="true"><Icon size={18} strokeWidth={1.75} /></span>
        <div className="ct-toast-text"><strong>{toast.title}</strong><span>{toast.text}</span></div>
        <IconButton className="ct-toast-close" size="small" aria-label="Dismiss" onClick={close}><X size={16} strokeWidth={1.75} /></IconButton>
      </div>
      {toast.actions && <div className="ct-toast-actions">{toast.actions}</div>}
    </aside>
  );
}
