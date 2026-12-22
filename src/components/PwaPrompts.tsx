import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

/** Event `beforeinstallprompt` (Chrome/Edge/Android) belum ada di lib DOM TypeScript. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'asakita-install-dismissed';

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

/**
 * Banner PWA di atas layar:
 * - "Pasang ASA KITA" saat browser menawarkan instalasi (sekali tutup = tidak muncul lagi di sesi itu).
 * - "Versi baru tersedia" saat service worker baru siap, supaya pengguna memuat ulang dengan sadar.
 */
export function PwaPrompts() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installDismissed, setInstallDismissed] = useState(() => sessionStorage.getItem(DISMISS_KEY) === '1');
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstallEvent(null);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const install = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    await installEvent.userChoice;
    setInstallEvent(null);
  };

  const dismissInstall = () => {
    sessionStorage.setItem(DISMISS_KEY, '1');
    setInstallDismissed(true);
  };

  const showInstall = !!installEvent && !installDismissed && !isStandalone();
  if (!needRefresh && !showInstall) return null;

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[60] w-[calc(100%-1.5rem)] max-w-sm font-sans" role="status">
      <div className="flex items-center gap-3 rounded-2xl bg-white border border-[#D9E7DF] shadow-lg px-3 py-2.5">
        <img src="/icons/icon-192.png" alt="" className="w-9 h-9 rounded-xl shrink-0" />
        <div className="flex-1 min-w-0">
          {needRefresh ? (
            <>
              <p className="text-[13px] font-bold text-[#182b23]">Versi baru tersedia</p>
              <p className="text-[11px] text-[#65736c]">Muat ulang untuk memakai pembaruan terbaru.</p>
            </>
          ) : (
            <>
              <p className="text-[13px] font-bold text-[#182b23]">Pasang ASA KITA</p>
              <p className="text-[11px] text-[#65736c]">Buka lebih cepat dari layar utama, seperti aplikasi.</p>
            </>
          )}
        </div>
        {needRefresh ? (
          <div className="flex gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setNeedRefresh(false)}
              className="px-2.5 py-1.5 rounded-lg text-[12px] font-semibold text-[#65736c] cursor-pointer"
            >
              Nanti
            </button>
            <button
              type="button"
              onClick={() => updateServiceWorker(true)}
              className="px-3 py-1.5 rounded-lg bg-[#147a42] text-white text-[12px] font-bold cursor-pointer"
            >
              Muat ulang
            </button>
          </div>
        ) : (
          <div className="flex gap-1.5 shrink-0">
            <button
              type="button"
              onClick={dismissInstall}
              className="px-2.5 py-1.5 rounded-lg text-[12px] font-semibold text-[#65736c] cursor-pointer"
            >
              Nanti
            </button>
            <button
              type="button"
              onClick={install}
              className="px-3 py-1.5 rounded-lg bg-[#147a42] text-white text-[12px] font-bold cursor-pointer"
            >
              Pasang
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
