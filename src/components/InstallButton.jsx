import { createElement, useState, useEffect } from 'react';
import './content/content.css';
import { Button } from '@mui/material';
import { Download, Monitor, Share, Smartphone } from 'lucide-react';
import ResponsiveDialog from './page/ResponsiveDialog';

const STEPS = [
  { icon: Monitor, title: 'Desktop (Chrome or Edge)', text: 'Click the install icon at the right of the address bar.' },
  { icon: Smartphone, title: 'Android', text: 'Chrome menu, then “Install app” or “Add to Home screen”.' },
  { icon: Share, title: 'iPhone and iPad', text: 'In Safari, tap Share, then “Add to Home Screen”.' },
];

export default function InstallButton() {
  const [showDialog, setShowDialog] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e) => setInstallPrompt(e);
    const handleAppInstalled = () => setInstallPrompt(null);
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!installPrompt) {
      setShowDialog(true);
      return;
    }
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') setInstallPrompt(null);
  };

  return (
    <>
      <Button variant="contained" onClick={handleInstallClick} startIcon={<Download size={18} strokeWidth={1.75} />}>
        Install app
      </Button>
      <ResponsiveDialog
        open={showDialog}
        onClose={() => setShowDialog(false)}
        title="Install RICGCW"
        description="Choose your device."
        actions={<Button onClick={() => setShowDialog(false)}>Close</Button>}
      >
        <div style={{ display: 'grid', gap: 12 }}>
          {STEPS.map(({ icon: Icon, title, text }) => (
            <div key={title} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <span className="ct-tile" aria-hidden="true">{createElement(Icon, { size: 18, strokeWidth: 1.75 })}</span>
              <div><strong style={{ fontSize: 14 }}>{title}</strong><div style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>{text}</div></div>
            </div>
          ))}
        </div>
      </ResponsiveDialog>
    </>
  );
}
