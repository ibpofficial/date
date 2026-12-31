import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import UnblurLogo from './UnblurLogo';

export default function InstallAppBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [dismissed, setDismissed] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;
    setIsStandalone(standalone);

    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (isStandalone || dismissed) return null;

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      setDismissed(true);
    } else {
      setShowHint((v) => !v);
    }
  };

  return (
    <div className="fixed bottom-20 md:bottom-5 left-4 right-4 md:left-auto md:right-5 md:max-w-sm z-40">
      <div className="glass-accent rounded-2xl p-4 shadow-2xl space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <UnblurLogo showText={false} size={30} />
            <div>
              <p className="text-sm font-semibold text-[#18131A]">Get the unblur app</p>
              <p className="text-xs text-[#5E5463]">Install on mobile or desktop Chrome</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss install prompt"
            className="p-1.5 rounded-lg text-[#5E5463] hover:text-[#18131A] min-w-[36px] min-h-[36px] flex items-center justify-center"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {showHint && (
          <p className="text-xs text-[#5E5463] bg-[#F3EFEA] border border-black/10 rounded-lg p-2.5 leading-relaxed">
            In Chrome, tap the browser menu (⋮) and choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.
          </p>
        )}

        <button
          type="button"
          onClick={handleInstall}
          className="w-full py-2.5 px-4 rounded-lg bg-[#E26D5C] hover:bg-[#D45A48] text-white font-semibold text-xs min-h-[44px] flex items-center justify-center gap-2 transition-colors"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Install unblur</span>
        </button>
      </div>
    </div>
  );
}
