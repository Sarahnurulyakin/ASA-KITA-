import { useEffect, useRef, useState } from 'react';
import { asakitaApi, DevOtpMessageDto } from '../api/asakitaApi';

/**
 * Tampil saat development, atau di build demo bila VITE_DEMO_OTP_INBOX=true
 * (pasangannya DEMO_OTP_INBOX=true di BE). Hanya untuk uji coba dengan data contoh:
 * siapa pun yang membuka situs bisa membaca OTP terakhir.
 */
export const SHOW_OTP_INBOX: boolean = import.meta.env.DEV || import.meta.env.VITE_DEMO_OTP_INBOX === 'true';
const LABEL = import.meta.env.DEV ? 'WA simulasi (dev)' : 'WA simulasi (demo)';
const POS_KEY = 'asakita-otp-inbox-pos';
const OPEN_KEY = 'asakita-otp-inbox-open';

type Pos = { x: number; y: number };

const readPos = (): Pos | null => {
  try {
    const v = JSON.parse(localStorage.getItem(POS_KEY) ?? 'null');
    return v && typeof v.x === 'number' && typeof v.y === 'number' ? v : null;
  } catch {
    return null;
  }
};

/** Jaga kotak tetap di dalam layar (mis. setelah jendela diperkecil). */
const clamp = (p: Pos, el: HTMLElement | null): Pos => {
  const w = el?.offsetWidth ?? 160;
  const h = el?.offsetHeight ?? 36;
  return {
    x: Math.min(Math.max(8, p.x), Math.max(8, window.innerWidth - w - 8)),
    y: Math.min(Math.max(8, p.y), Math.max(8, window.innerHeight - h - 8)),
  };
};

/**
 * "Kotak masuk WA (simulasi)": kode OTP terakhir yang dikirim BE lewat pengirim WhatsApp mock,
 * jadi penguji tidak perlu membuka terminal atau log BE.
 */
export function DevOtpInbox({ corner = 'left' }: { corner?: 'left' | 'right' } = {}) {
  const [messages, setMessages] = useState<DevOtpMessageDto[]>([]);
  // Bawaan: diciutkan jadi pil kecil agar tidak menghalangi tombol aplikasi.
  const [open, setOpen] = useState(() => localStorage.getItem(OPEN_KEY) === '1');
  const [pos, setPos] = useState<Pos | null>(readPos);
  const boxRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ dx: number; dy: number; sx: number; sy: number; moved: boolean } | null>(null);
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

  useEffect(() => {
    localStorage.setItem(OPEN_KEY, open ? '1' : '0');
    // Saat dibuka/ditutup ukurannya berubah: pastikan tetap terlihat di layar.
    setPos((p) => (p ? clamp(p, boxRef.current) : p));
  }, [open]);

  useEffect(() => {
    const onResize = () => setPos((p) => (p ? clamp(p, boxRef.current) : p));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  if (!SHOW_OTP_INBOX || !available) return null;
  const latest = messages[0];

  // Geser dengan menahan judul kotak (mouse atau sentuh). Klik tanpa geser = buka/ciutkan.
  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    const r = boxRef.current?.getBoundingClientRect();
    if (!r) return;
    drag.current = { dx: e.clientX - r.left, dy: e.clientY - r.top, sx: e.clientX, sy: e.clientY, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 5) return;
    d.moved = true;
    setPos(clamp({ x: e.clientX - d.dx, y: e.clientY - d.dy }, boxRef.current));
  };
  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (d.moved) {
      setPos((p) => {
        if (p) localStorage.setItem(POS_KEY, JSON.stringify(p));
        return p;
      });
    } else {
      setOpen((o) => !o);
    }
  };

  const placement = pos
    ? { left: pos.x, top: pos.y }
    : corner === 'right'
      ? { right: 16, bottom: 16 }
      : { left: 16, bottom: 16 };

  return (
    <div
      ref={boxRef}
      style={placement}
      className={`fixed z-50 font-sans ${open ? 'w-64' : 'w-auto'} select-none`}
    >
      <button
        type="button"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (drag.current = null)}
        title="Klik untuk buka/ciutkan, tahan dan geser untuk memindahkan"
        aria-expanded={open}
        className={`w-full flex items-center justify-between gap-2 px-3 py-2 bg-[#075E54] text-white text-[11px] font-bold cursor-grab active:cursor-grabbing touch-none shadow-lg ${
          open ? 'rounded-t-xl' : 'rounded-full'
        }`}
      >
        <span className="whitespace-nowrap">
          💬 {open ? LABEL : 'WA'}
          {latest && !open ? ` · ${latest.code ?? 'undangan'}` : ''}
        </span>
        <span aria-hidden>{open ? '–' : '+'}</span>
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
