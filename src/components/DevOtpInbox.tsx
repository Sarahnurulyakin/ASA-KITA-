import { useEffect, useState } from 'react';
import { asakitaApi, DevOtpMessageDto } from '../api/asakitaApi';

/**
 * Tampil saat development, atau di build demo bila VITE_DEMO_OTP_INBOX=true
 * (pasangannya DEMO_OTP_INBOX=true di BE). Hanya untuk uji coba dengan data contoh:
 * siapa pun yang membuka situs bisa membaca OTP terakhir.
 */
export const SHOW_OTP_INBOX: boolean = import.meta.env.DEV || import.meta.env.VITE_DEMO_OTP_INBOX === 'true';
const LABEL = import.meta.env.DEV ? 'WA simulasi (dev)' : 'WA simulasi (demo)';

/**
 * "Kotak masuk WA (simulasi)": kode OTP terakhir yang dikirim BE lewat pengirim WhatsApp mock,
 * jadi penguji tidak perlu membuka terminal atau log BE.
 */
export function DevOtpInbox({ corner = 'left' }: { corner?: 'left' | 'right' } = {}) {
  const [messages, setMessages] = useState<DevOtpMessageDto[]>([]);
  const [open, setOpen] = useState(true);
  const [available, setAvailable] = useState(true);
  const [mountedAt] = useState(() => Date.now() - 60_000);

  useEffect(() => {
    if (!SHOW_OTP_INBOX) return;
    let active = true;
    const tick = async () => {
      try {
        const res = await asakitaApi.devOtpOutbox();
        if (active) {
          setMessages(res.filter((m) => new Date(m.at).getTime() >= mountedAt));
          setAvailable(true);
        }
      } catch {
        if (active) setAvailable(false);
      }
    };
    void tick();
    const id = window.setInterval(() => void tick(), 2500);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [mountedAt]);

  if (!SHOW_OTP_INBOX || !available) return null;
  const latest = messages[0];

  return (
    <div className={`fixed bottom-4 ${corner === 'right' ? 'right-4' : 'left-4'} z-50 w-64 font-sans`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-3 py-2 rounded-t-xl bg-[#075E54] text-white text-[11px] font-bold cursor-pointer"
      >
        <span>💬 {LABEL} {latest && !open ? `· ${latest.code ?? 'undangan'}` : ''}</span>
        <span>{open ? '–' : '+'}</span>
      </button>
      {open && (
        <div className="bg-white border border-t-0 border-[#D1D5DB] rounded-b-xl p-3 shadow-lg space-y-2">
          {messages.length === 0 ? (
            <p className="text-[11px] text-[#6B7280]">
              Belum ada OTP. Kode akan muncul di sini saat Anda daftar, masuk sebagai Admin, atau lupa sandi.
            </p>
          ) : (
            messages.map((m, i) => (
              <div key={`${m.at}-${i}`} className={i === 0 ? '' : 'opacity-50'}>
                <div className="text-[10px] text-[#6B7280]">
                  {m.to} · {m.template} · {new Date(m.at).toLocaleTimeString('id-ID')}
                </div>
                {m.link ? (
                  <div className="mt-0.5">
                    <p className="text-[11px] text-[#1F2937]">
                      Undangan jadi CP Operasional{m.organization ? ` di ${m.organization}` : ''}.
                    </p>
                    {i === 0 && (
                      <a href={m.link} className="text-[11px] font-bold text-[#075E54] underline">
                        Buka tautan undangan →
                      </a>
                    )}
                  </div>
                ) : (
                <div className="flex items-center justify-between">
                  <span className="text-xl font-extrabold tracking-[0.25em] text-[#075E54]">{m.code}</span>
                  {i === 0 && (
                    <button
                      type="button"
                      onClick={() => void navigator.clipboard?.writeText(m.code ?? '')}
                      className="text-[10px] font-bold text-[#075E54] underline cursor-pointer"
                    >
                      salin
                    </button>
                  )}
                </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
