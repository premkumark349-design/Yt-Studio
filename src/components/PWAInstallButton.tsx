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
            Installed icon set to your custom icon
          </div>
        </div>
      </div>

      {isInstallable ? (
        <button
          type="button"
          onClick={install}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3ea6ff] text-[#0f0f0f] text-[12px] font-bold shrink-0 active:scale-95 transition-transform"
        >
          <Download className="w-3.5 h-3.5" />
          Install
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setShowGuide((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2a2a2a] hover:bg-[#353535] text-white text-[12px] font-semibold shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          {isIOS ? 'iOS Guide' : 'How to install'}
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-xs rounded-2xl bg-[#1f1f1f] border border-white/10 p-4 space-y-2.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5">
              <img
                src="/assets/pwa-192x192.png"
                alt="App icon"
                className="w-10 h-10 rounded-xl"
              />
              <div>
                <div className="text-[14px] font-bold text-white">
                  Install Studio App
                </div>
                <div className="text-[11.5px] text-[#aaaaaa]">
                  Add to your home screen
                </div>
              </div>
            </div>
            <p className="text-[12.5px] text-[#d4d4d4] leading-relaxed">
              {isIOS
                ? '1. Tap the Share button in Safari.\n2. Scroll down and tap "Add to Home Screen".'
                : '1. Open the browser menu (⋮) in Chrome.\n2. Tap "Install app" or "Add to Home screen".'}
            </p>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2 rounded-xl bg-[#2c2c2c] hover:bg-[#383838] text-[12.5px] font-semibold text-white"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
