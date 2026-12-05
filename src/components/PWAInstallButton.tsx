import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  return (
    <div className="space-y-3">
      <div className="bg-[#1f1f1f] rounded-xl p-3.5 border border-white/[0.06] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src="/assets/pwa-192x192.png"
            alt="Installed app icon"
            className="w-10 h-10 rounded-xl shrink-0 border border-white/10"
          />
          <div className="min-w-0">
            <div className="text-[12.5px] font-bold text-white truncate">
              Install App (Home Screen)
            </div>
            <div className="text-[11px] text-[#aaaaaa] truncate">
              Add Studio to your home screen
            </div>
          </div>
        </div>

        {isInstallable ? (
          <button
            type="button"
            onClick={() => void install()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3ea6ff] text-[#0f0f0f] text-[12px] font-bold shrink-0 active:scale-95 transition-transform"
          >
            <Download className="w-3.5 h-3.5" />
            Install
          </button>
        ) : (
          <button
            type="button"
            aria-expanded={showGuide}
            onClick={() => setShowGuide((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2a2a2a] hover:bg-[#353535] text-white text-[12px] font-semibold shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            {showGuide ? 'Close guide' : isIOS ? 'iOS Guide' : 'How to install'}
          </button>
        )}
      </div>

      {showGuide && (
        <div
          role="region"
          aria-label="Installation instructions"
          className="rounded-xl bg-[#1f1f1f] border border-[#3ea6ff]/30 p-4 space-y-3"
        >
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/pwa-192x192.png"
              alt="Studio app icon"
              className="w-10 h-10 rounded-xl"
            />
            <div>
              <div className="text-[14px] font-bold text-white">
                Install Studio App
              </div>
              <div className="text-[11.5px] text-[#aaaaaa]">
                Add it to your phone's home screen
              </div>
            </div>
          </div>
          <ol className="list-decimal pl-5 text-[12.5px] text-[#d4d4d4] leading-relaxed space-y-1">
            {isIOS ? (
              <>
                <li>Open this website in Safari.</li>
                <li>Tap the Share button.</li>
                <li>Choose "Add to Home Screen".</li>
              </>
            ) : (
              <>
                <li>Open this website in Google Chrome.</li>
                <li>Tap the three-dot menu (⋮).</li>
                <li>Choose "Install app" or "Add to Home screen".</li>
                <li>Tap Install to confirm.</li>
              </>
            )}
          </ol>
          <button
            type="button"
            onClick={() => setShowGuide(false)}
            className="w-full py-2 rounded-xl bg-[#2c2c2c] hover:bg-[#383838] text-[12.5px] font-semibold text-white"
          >
            Got it
          </button>
        </div>
      )}
    </div>
  );
};
