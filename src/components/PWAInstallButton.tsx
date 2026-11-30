import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { usePWAInstall, useOnlineStatus } from '../hooks/usePWAInstall.ts';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#381B45] px-4 py-2 text-sm font-medium text-[#FFF9F7] transition-colors hover:bg-[#4F2960] dark:bg-[#E9B96E] dark:text-[#14091B] dark:hover:bg-[#f0c784] whitespace-nowrap shrink-0"
      >
        <Download className="h-4 w-4" />
        <span>{compact ? 'Install' : 'Install ANBU App'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#381B45]/20 bg-white px-4 py-2 text-sm font-medium text-[#381B45] transition-colors hover:bg-[#381B45]/5 dark:border-white/15 dark:bg-[#1F1029] dark:text-[#F8EFFB] whitespace-nowrap shrink-0"
        >
          <Smartphone className="h-4 w-4" />
          <span>Install on iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-3xl bg-[#FFF9F7] p-6 shadow-xl dark:bg-[#1F1029]">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-semibold text-[#381B45] dark:text-[#FFF9F7]">
                  Install ANBU on iPhone
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close"
                  className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ol className="mt-4 space-y-2 text-sm text-[#4A3654] dark:text-[#D5C3DE]">
                <li>1. Tap the <strong>Share</strong> icon in Safari’s bottom bar.</li>
                <li>2. Scroll down and select <strong>Add to Home Screen</strong>.</li>
                <li>3. Launch <strong>ANBU (அன்பு)</strong> directly like a native app.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-[#381B45] text-sm font-medium text-white dark:bg-[#FF647C]"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setShowIOSGuide(true)}
      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#381B45]/20 bg-white/80 px-4 py-2 text-sm font-medium text-[#381B45] transition-colors hover:bg-[#381B45]/5 dark:border-white/15 dark:bg-[#1F1029] dark:text-[#F8EFFB] whitespace-nowrap shrink-0"
    >
      <Smartphone className="h-4 w-4" />
      <span>{compact ? 'PWA Ready' : 'Install as PWA'}</span>
      {showIOSGuide && (
        <span className="sr-only">PWA installation tip</span>
      )}
    </button>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 left-4 z-50 flex items-center gap-2 rounded-xl bg-[#381B45] px-4 py-2.5 text-xs font-medium text-[#FFF9F7] shadow-lg lg:bottom-6"
    >
      <WifiOff className="h-4 w-4 text-[#E9B96E]" />
      <span>Offline mode — showing cached ANBU screens</span>
    </div>
  );
};
