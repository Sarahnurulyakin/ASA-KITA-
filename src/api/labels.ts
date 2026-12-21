import { ApiError } from './client';

/** Ubah error dari BE menjadi kalimat yang bisa dibaca pengguna (termasuk detail per kolom). */
export function errorText(e: unknown): string {
  if (e instanceof ApiError) {
    const details = Array.isArray(e.details)
      ? e.details
          .map((d) => [d.field, d.message].filter(Boolean).join(': '))
          .filter(Boolean)
          .join('; ')
      : '';
    return details ? `${e.message} (${details})` : e.message;
  }
  if (e instanceof Error) return e.message;
  return 'Terjadi kesalahan. Coba lagi.';
}

export function fmtDateTime(iso?: string | null): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function fmtRupiah(n?: number | null): string {
  if (n === null || n === undefined) return '-';
  return `Rp${n.toLocaleString('id-ID')}`;
}

/** Status umum subjek verifikasi (akun, organisasi, CP, hibah, pengajuan). */
export const SUBJECT_STATUS_LABEL: Record<string, string> = {
  DRAF: 'Draf',
  DIAJUKAN: 'Menunggu verifikasi',
  MENUNGGU_VERIFIKASI: 'Menunggu verifikasi',
  PERLU_REVISI: 'Perlu revisi',
  TERVERIFIKASI: 'Terverifikasi',
  DITOLAK: 'Ditolak',
  DITANGGUHKAN: 'Ditangguhkan',
  DALAM_PROSES: 'Dalam proses penyaluran',
  TERPENUHI: 'Terpenuhi',
  TERSALURKAN: 'Tersalurkan',
  DIBATALKAN: 'Dibatalkan',
  DITARIK: 'Ditarik',
  KEDALUWARSA: 'Kedaluwarsa',
  TIDAK_TERSEDIA: 'Tidak tersedia',
  NONAKTIF: 'Nonaktif',
};

/**
 * Status pengiriman + siapa yang harus bertindak berikutnya.
 * Ini inti alur tahap 5–6: setiap status punya satu pihak yang ditunggu.
 */
export const SHIPMENT_STATUS: Record<
  string,
  { label: string; waitingFor: 'ADMIN' | 'DONATUR' | 'CP' | 'ADMIN_ATAU_DONATUR' | 'SELESAI'; hint: string }
> = {
  MENUNGGU_RINCIAN: {
    label: 'Menunggu rincian kirim',
    waitingFor: 'ADMIN_ATAU_DONATUR',
    hint: 'Metode 1: Donatur mengisi cara kirim. Metode 2: Admin mengisi kurir & ongkir.',
  },
  MENUNGGU_PERSETUJUAN_ONGKIR: {
    label: 'Menunggu CP setujui ongkir',
    waitingFor: 'CP',
    hint: 'CP organisasi harus menyetujui atau menolak ongkir sebelum barang dikirim.',
  },
  MENUNGGU_PERSETUJUAN_ULANG: {
    label: 'Menunggu CP setujui ongkir baru',
    waitingFor: 'CP',
    hint: 'Ongkir naik setelah disetujui, CP perlu menyetujui ulang.',
  },
  SIAP_DIKIRIM: {
    label: 'Siap dikirim',
    waitingFor: 'ADMIN_ATAU_DONATUR',
    hint: 'Metode 1: Donatur mengirim & unggah bukti. Metode 2: Admin memesan kurir.',
  },
  KURIR_DIPESAN: {
    label: 'Kurir sudah dipesan',
    waitingFor: 'ADMIN_ATAU_DONATUR',
    hint: 'Tandai dikirim dengan foto bukti setelah kurir menjemput.',
  },
  DIKIRIM: {
    label: 'Dalam perjalanan',
    waitingFor: 'CP',
    hint: 'CP mengonfirmasi penerimaan dengan foto bukti terima.',
  },
  DITERIMA: {
    label: 'Diterima — perlu diselesaikan Admin',
    waitingFor: 'ADMIN',
    hint: 'Admin memeriksa bukti terima (CK-SHP-05) lalu menyelesaikan transaksi.',
  },
  SELESAI: { label: 'Selesai', waitingFor: 'SELESAI', hint: 'Transaksi tuntas.' },
  GAGAL: { label: 'Gagal', waitingFor: 'SELESAI', hint: 'Pengiriman ditandai gagal.' },
  DIBATALKAN: { label: 'Dibatalkan', waitingFor: 'SELESAI', hint: 'Pengiriman dibatalkan.' },
};

export const WAITING_LABEL: Record<string, string> = {
  ADMIN: 'Giliran Admin',
  DONATUR: 'Giliran Donatur',
  CP: 'Giliran CP organisasi',
  ADMIN_ATAU_DONATUR: 'Giliran Admin (M2) / Donatur (M1)',
  SELESAI: 'Tidak ada tindakan',
};

export const URGENCY_LABEL: Record<string, string> = {
  MENDESAK: 'Mendesak',
  MINGGU_INI: 'Minggu ini',
  REGULER: 'Reguler',
};

export const APPEAL_TYPE_LABEL: Record<string, string> = {
  PENOLAKAN_DONATUR: 'Penolakan akun donatur',
  PENOLAKAN_ORGANISASI: 'Penolakan organisasi',
  PENOLAKAN_CP: 'Penolakan CP',
  PENOLAKAN_PENGAJUAN: 'Penolakan pengajuan',
  PENOLAKAN_HIBAH: 'Penolakan hibah',
  KEBUTUHAN_MENDESAK: 'Kebutuhan mendesak (pengecualian kuota)',
  KENDALA_PENYALURAN: 'Kendala penyaluran',
};
