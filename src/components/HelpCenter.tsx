import React, { useState } from 'react';
import { ChevronDown, ChevronRight, HelpCircle, MessageCircle } from 'lucide-react';
import { ModalSheet } from './ui/Primitives';

/**
 * Pusat Bantuan: FAQ per peran + tombol "Hubungi Admin" yang membuka WhatsApp.
 * Nomor admin diatur lewat VITE_ADMIN_WHATSAPP (format internasional tanpa "+", mis. 6281234567890).
 */
export type HelpRole = 'penerima' | 'donatur' | 'umum';

const ADMIN_WA = ((import.meta.env.VITE_ADMIN_WHATSAPP as string | undefined) ?? '6281100000900').replace(/\D/g, '');

export function adminWhatsAppUrl(role: HelpRole, topic?: string): string {
  const who = role === 'penerima' ? 'penerima (CP organisasi)' : role === 'donatur' ? 'donatur' : 'pengguna';
  const text = `Assalamu'alaikum Admin ASA KITA, saya ${who}. Saya butuh bantuan${topic ? ` tentang: ${topic}` : ''}.`;
  return `https://wa.me/${ADMIN_WA}?text=${encodeURIComponent(text)}`;
}

type Faq = { q: string; a: string };

const COMMON: Faq[] = [
  {
    q: 'Apakah ASA KITA menerima donasi uang?',
    a: 'Tidak. ASA KITA hanya menyalurkan barang dan pangan. Ongkir pun dibayar langsung ke kurir, bukan lewat ASA KITA.',
  },
  {
    q: 'Kode OTP tidak masuk ke WhatsApp, bagaimana?',
    a: 'Pastikan nomor aktif di WhatsApp, tunggu 60 detik lalu ketuk "Kirim ulang". Bila tetap tidak masuk, hubungi Admin lewat tombol di bawah.',
  },
  {
    q: 'Bagaimana data pribadi saya dilindungi?',
    a: 'Sesuai UU PDP, nomor WA dan alamat dienkripsi. Donatur dan penerima hanya melihat nama samaran dan kecamatan. Riwayat akses data bisa Anda lihat di menu Profil.',
  },
  {
    q: 'Lupa kata sandi?',
    a: 'Di halaman Masuk, ketuk "Lupa kata sandi", masukkan nomor WA, lalu ikuti kode OTP untuk membuat sandi baru.',
  },
];

const FAQ: Record<HelpRole, Faq[]> = {
  penerima: [
    {
      q: 'Kenapa pengajuan saya belum bisa dikirim?',
      a: 'Pengajuan baru bisa dikirim setelah organisasi dan CP Utama diverifikasi Admin (maks. 24 jam kerja). Cek status di Beranda.',
    },
    {
      q: 'Berapa kali saya boleh mengajukan?',
      a: 'Setiap organisasi boleh punya maksimal 2 pengajuan aktif sekaligus, agar bantuan merata. Slot kembali kosong setelah pengajuan selesai atau dibatalkan. Untuk kondisi darurat, ajukan banding "Kebutuhan mendesak".',
    },
    {
      q: 'Apa arti status "Perlu perbaikan"?',
      a: 'Admin meminta data atau bukti tambahan. Buka Lacak Status, baca catatan Admin, perbaiki, lalu kirim ulang.',
    },
    {
      q: 'Siapa yang menanggung ongkir?',
      a: 'Bila donatur tidak mengantar sendiri, Admin mengajukan ongkir. Anda menyetujui besarannya dulu, lalu membayar langsung ke kurir saat barang tiba (COD) atau sesuai kesepakatan.',
    },
    {
      q: 'Barang sudah sampai, apa yang harus dilakukan?',
      a: 'Buka Lacak Status → "Konfirmasi terima". Isi jumlah yang diterima, kondisi barang, dan foto bukti. Setelah itu Admin menutup transaksi.',
    },
    {
      q: 'Saya tidak setuju dengan keputusan Admin.',
      a: 'Anda bisa mengajukan banding dari halaman pengajuan yang ditolak. Banding ditinjau Admin lain yang tidak membuat keputusan awal.',
    },
  ],
  donatur: [
    {
      q: 'Kenapa hibah saya belum muncul ke penerima?',
      a: 'Setiap hibah diperiksa Admin dulu (kelayakan, kedaluwarsa, lokasi jemput). Setelah lolos, Admin mencarikan penerima yang paling membutuhkan.',
    },
    {
      q: 'Apakah identitas saya terlihat oleh penerima?',
      a: 'Tidak, bila Mode Ikhlas (anonim) aktif: penerima hanya melihat "Hamba Allah". Anda bisa mengubahnya di Profil.',
    },
    {
      q: 'Saya harus mengantar sendiri?',
      a: 'Tidak wajib. Pilih "Donatur kirim sendiri" atau "ASA KITA atur kurir". Untuk pilihan kedua, Admin memesan kurir dan penerima yang menyetujui ongkir.',
    },
    {
      q: 'Makanan apa yang boleh dihibahkan?',
      a: 'Makanan layak konsumsi dan halal, tersegel bila kemasan, dengan batas layak konsumsi yang jelas. Admin memeriksa setiap hibah makanan sebelum dicocokkan.',
    },
    {
      q: 'Bagaimana saya tahu barang sudah sampai?',
      a: 'Pantau di menu Riwayat. Statusnya berubah menjadi "Diterima" lalu "Selesai" setelah penerima mengonfirmasi jumlah dan kondisi barang.',
    },
  ],
  umum: [],
};

export const HelpCenterCard: React.FC<{ role: HelpRole }> = ({ role }) => {
  const [open, setOpen] = useState(false);
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const items = [...FAQ[role], ...COMMON];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full bg-white rounded-2xl p-3.5 border border-[#E5EBE7] flex items-center gap-3 text-left hover:border-[#0B6E3D] cursor-pointer"
      >
        <span className="w-9 h-9 rounded-xl bg-[#E7F6EC] text-[#0B6E3D] flex items-center justify-center shrink-0">
          <HelpCircle className="w-4.5 h-4.5" />
        </span>
        <span className="flex-1">
          <span className="block text-xs font-extrabold text-[#182B23]">Pusat Bantuan & FAQ</span>
          <span className="block text-[10.5px] text-[#65736C]">Pertanyaan umum & hubungi Admin via WhatsApp</span>
        </span>
        <ChevronRight className="w-4 h-4 text-[#65736C]" />
      </button>

      <ModalSheet open={open} onClose={() => setOpen(false)} title="Pusat Bantuan" position="bottom">
        <p className="text-[11.5px] text-[#65736C] -mt-1 mb-3">Jawaban cepat untuk pertanyaan yang paling sering ditanyakan.</p>
        <ul className="space-y-2">
          {items.map((f, i) => {
            const isOpen = openIdx === i;
            return (
              <li key={f.q} className={`rounded-2xl ${isOpen ? 'bg-[#E7F6EC]' : 'bg-[#F8FAF9]'}`}>
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : i)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center gap-2 px-3.5 py-3 text-left cursor-pointer"
                >
                  <span className="flex-1 text-[12px] font-bold text-[#182B23]">{f.q}</span>
                  <ChevronDown className={`w-4 h-4 text-[#0B6E3D] transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && <p className="px-3.5 pb-3 -mt-1 text-[11.5px] leading-relaxed text-[#3C4A43]">{f.a}</p>}
              </li>
            );
          })}
        </ul>

        <div className="mt-4 rounded-2xl bg-[#FBF6E3] p-3.5">
          <p className="text-[12px] font-bold text-[#182B23]">Belum terjawab?</p>
          <p className="text-[11px] text-[#65736C] mt-0.5">Admin akan membalas secepatnya pada jam kerja.</p>
          <a
            href={adminWhatsAppUrl(role, openIdx !== null ? items[openIdx]?.q : undefined)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 h-11 rounded-[14px] bg-[#16A34A] hover:bg-[#0B6E3D] text-white text-[12.5px] font-bold flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-4 h-4" /> Hubungi Admin via WhatsApp
          </a>
        </div>
      </ModalSheet>
    </>
  );
};

/** Tautan kecil "Butuh bantuan? Hubungi Admin" untuk layar masuk/daftar. */
export const ContactAdminLink: React.FC<{ role?: HelpRole; className?: string }> = ({ role = 'umum', className = '' }) => (
  <a
    href={adminWhatsAppUrl(role)}
    target="_blank"
    rel="noopener noreferrer"
    className={`inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#0B6E3D] hover:underline ${className}`}
  >
    <MessageCircle className="w-3.5 h-3.5" /> Butuh bantuan? Hubungi Admin via WhatsApp
  </a>
);
