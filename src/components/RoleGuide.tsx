import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, HelpCircle, X } from 'lucide-react';

/* =====================================================================
 * Panduan singkat per peran (Penerima / Donatur).
 * - Muncul otomatis satu kali saat pertama membuka beranda.
 * - Bisa dibuka lagi kapan saja lewat tombol "?" di beranda.
 * Isi langkah mengikuti alur BE yang sebenarnya (status pengajuan → matching → pengiriman).
 * ===================================================================== */

export type GuideRole = 'penerima' | 'donatur';

type GuideStep = { title: string; body: string; who: 'Anda' | 'Admin' | 'Donatur' | 'Penerima' };

const GUIDES: Record<GuideRole, { title: string; intro: string; steps: GuideStep[]; tip: string }> = {
  penerima: {
    title: 'Cara mendapatkan bantuan',
    intro: 'Tujuh langkah dari pengajuan sampai barang diterima. Kami jaga identitas Anda: donatur hanya melihat inisial & kecamatan.',
    steps: [
      {
        who: 'Anda',
        title: 'Lengkapi verifikasi organisasi',
        body: 'Unggah KTP CP, dokumen organisasi, dan surat tugas. Status verifikasi tampil di beranda. Anda baru bisa mengajukan setelah disetujui Admin.',
      },
      {
        who: 'Anda',
        title: 'Ajukan kebutuhan',
        body: 'Tekan tombol + atau "Ajukan" → pilih barang → isi jumlah jiwa, urgensi, dan alasan (min. 20 karakter) → Pratinjau → Kirim. Maksimal 2 pengajuan aktif.',
      },
      {
        who: 'Admin',
        title: 'Pengajuan diperiksa',
        body: 'Admin memeriksa dalam ±24 jam. Bila diminta perbaikan, buka pengajuan dari Riwayat lalu kirim ulang.',
      },
      {
        who: 'Admin',
        title: 'Dicocokkan dengan donatur',
        body: 'Admin memasangkan pengajuan Anda dengan hibah yang sama di wilayah terdekat. Donatur lalu menyetujui.',
      },
      {
        who: 'Anda',
        title: 'Setujui ongkir (bila ada)',
        body: 'Jika donatur mengirim lewat kurir dan ongkir ditanggung organisasi, tombol persetujuan muncul di "Lacak Status".',
      },
      {
        who: 'Anda',
        title: 'Konfirmasi barang diterima',
        body: 'Saat barang tiba, tekan "Konfirmasi Terima", unggah foto barang (tanpa wajah), dan isi jumlah yang diterima.',
      },
      {
        who: 'Admin',
        title: 'Selesai',
        body: 'Admin memeriksa bukti dua sisi lalu menutup penyaluran. Tidak puas dengan keputusan? Gunakan Kanal Banding.',
      },
    ],
    tip: 'Bingung langkah berikutnya? Buka "Lacak Status" — kartu "PERLU TINDAKAN ANDA" selalu memberi tahu apa yang harus dilakukan.',
  },
  donatur: {
    title: 'Cara berbagi di ASA KITA',
    intro: 'Enam langkah dari menawarkan hibah sampai barang diterima. Bantuan berupa barang & makanan — bukan uang.',
    steps: [
      {
        who: 'Anda',
        title: 'Verifikasi akun donatur',
        body: 'Lengkapi data diri sekali saja. Admin memeriksa agar semua pihak saling percaya.',
      },
      {
        who: 'Anda',
        title: 'Tawarkan hibah',
        body: 'Tekan + → pilih Hibah Barang atau Hibah Makanan → isi barang, jumlah, foto (dan tanggal kedaluwarsa untuk makanan) → Kirim.',
      },
      {
        who: 'Admin',
        title: 'Hibah diperiksa & dicocokkan',
        body: 'Admin memeriksa hibah Anda, lalu mencarikan pengajuan yang paling membutuhkan di wilayah terdekat.',
      },
      {
        who: 'Anda',
        title: 'Setujui penerima',
        body: 'Anda mendapat notifikasi "Hasil Matching". Tinjau profil penerima (inisial & kecamatan), lalu Setujui atau tolak dengan alasan.',
      },
      {
        who: 'Anda',
        title: 'Atur & kirim barang',
        body: 'Isi cara kirim (antar sendiri / kurir) beserta ongkirnya. Setelah siap, kirim barang lalu unggah foto bukti serah terima. Bila ASA KITA yang mengatur kurir, Anda cukup menunggu.',
      },
      {
        who: 'Penerima',
        title: 'Diterima & selesai',
        body: 'Penerima mengonfirmasi dengan foto, Admin menutup penyaluran, dan Anda menerima kabar beserta doanya.',
      },
    ],
    tip: 'Aktifkan Mode Ikhlas di Profil agar nama Anda tampil sebagai "Hamba Allah".',
  },
};

const WHO_STYLE: Record<GuideStep['who'], string> = {
  Anda: 'bg-[#0B6E3D] text-white',
  Admin: 'bg-[#EAF2FB] text-[#284D71]',
  Donatur: 'bg-[#FBEAE7] text-[#A32B2B]',
  Penerima: 'bg-[#E7F6EC] text-[#0B6E3D]',
};

const storageKey = (role: GuideRole) => `asakita_guide_seen_${role}`;

/** State panduan: terbuka otomatis bila peran ini belum pernah melihatnya. */
export function useRoleGuide(role: GuideRole) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (localStorage.getItem(storageKey(role)) !== '1') setOpen(true);
  }, [role]);
  const close = () => {
    localStorage.setItem(storageKey(role), '1');
    setOpen(false);
  };
  return { open, show: () => setOpen(true), close };
}

/** Tombol "?" kecil untuk header hijau beranda. */
export const RoleGuideButton: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label="Panduan"
    title="Panduan"
    className="h-8 pl-2 pr-2.5 rounded-full bg-black/15 flex items-center gap-1 text-[11px] font-bold cursor-pointer"
  >
    <HelpCircle className="w-4 h-4" />
    Panduan
  </button>
);

/** Lembar panduan bertahap. Letakkan di akar layar (elemen `relative`). */
export const RoleGuideSheet: React.FC<{ role: GuideRole; open: boolean; onClose: () => void }> = ({
  role,
  open,
  onClose,
}) => {
  const g = GUIDES[role];
  const [page, setPage] = useState<'intro' | number>('intro');
  useEffect(() => {
    if (open) setPage('intro');
  }, [open]);
  if (!open) return null;

  return (
    <div className="absolute inset-0 z-50 bg-[#182B23]/50 backdrop-blur-[1.5px] flex items-end" onClick={onClose}>
      <div
        className="bg-white w-full rounded-t-[28px] p-5 pb-6 max-h-[88%] overflow-y-auto no-scrollbar animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10.5px] font-bold tracking-wider text-[#0B6E3D]">PANDUAN</p>
            <h3 className="text-[19px] font-bold text-[#182B23] leading-tight">{g.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panduan"
            className="w-8 h-8 rounded-full bg-[#F3F4F2] flex items-center justify-center text-[#3C4A43] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {page === 'intro' ? (
          <>
            <p className="text-[12.5px] text-[#65736C] mt-2 leading-relaxed">{g.intro}</p>
            <ol className="mt-4 space-y-2">
              {g.steps.map((s, i) => (
                <li key={s.title}>
                  <button
                    type="button"
                    onClick={() => setPage(i)}
                    className="w-full flex items-center gap-3 p-3 rounded-[18px] bg-[#F8FAF9] hover:bg-[#E7F6EC] text-left cursor-pointer"
                  >
                    <span className="w-7 h-7 rounded-full bg-[#E7F6EC] text-[#0B6E3D] text-xs font-bold flex items-center justify-center shrink-0">
                      {i + 1}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-[13px] font-bold text-[#182B23]">{s.title}</span>
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${WHO_STYLE[s.who]}`}>{s.who}</span>
                  </button>
                </li>
              ))}
            </ol>
            <div className="mt-3 rounded-[18px] bg-[#FBF6E3] p-3 text-[11.5px] text-[#805D20] leading-relaxed">
              <b>Tips:</b> {g.tip}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-12 rounded-[16px] bg-[#E7F6EC] text-[#0B6E3D] text-sm font-semibold cursor-pointer"
              >
                Nanti saja
              </button>
              <button
                type="button"
                onClick={() => setPage(0)}
                className="h-12 rounded-[16px] bg-[#0B6E3D] text-white text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                Mulai <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </>
        ) : (
          (() => {
            const s = g.steps[page];
            const last = page === g.steps.length - 1;
            return (
              <>
                <div className="flex gap-1 mt-3">
                  {g.steps.map((_, i) => (
                    <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= page ? 'bg-[#16A34A]' : 'bg-[#E3E8E4]'}`} />
                  ))}
                </div>
                <div className="mt-4 rounded-[22px] bg-[#E7F6EC] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[#0B6E3D]">
                      Langkah {page + 1} dari {g.steps.length}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${WHO_STYLE[s.who]}`}>
                      Giliran: {s.who}
                    </span>
                  </div>
                  <p className="text-[17px] font-bold text-[#182B23] mt-2">{s.title}</p>
                  <p className="text-[13px] text-[#3C4A43] mt-1.5 leading-relaxed">{s.body}</p>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPage(page === 0 ? 'intro' : page - 1)}
                    className="h-12 rounded-[16px] bg-[#F3F4F2] text-[#3C4A43] text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" /> Kembali
                  </button>
                  <button
                    type="button"
                    onClick={() => (last ? onClose() : setPage(page + 1))}
                    className="h-12 rounded-[16px] bg-[#0B6E3D] text-white text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {last ? 'Saya paham' : 'Lanjut'} {!last && <ArrowRight className="w-4 h-4" />}
                  </button>
                </div>
              </>
            );
          })()
        )}
      </div>
    </div>
  );
};
