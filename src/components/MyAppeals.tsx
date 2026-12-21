import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Scale, XCircle } from 'lucide-react';
import { asakitaApi, MyAppealDto } from '../api/asakitaApi';
import { getAuthToken } from '../api/client';
import { APPEAL_TYPE_LABEL, fmtDateTime } from '../api/labels';

const STATUS: Record<MyAppealDto['status'], { label: string; hint: string; cls: string; icon: React.ReactNode }> = {
  DIAJUKAN: {
    label: 'Menunggu ditinjau',
    hint: 'Banding masuk antrean dan akan ditinjau Admin. Bila membanding keputusan, peninjaunya Admin lain.',
    cls: 'bg-[#EAF2FB] text-[#284D71]',
    icon: <Clock className="w-4 h-4" />,
  },
  DITINJAU: {
    label: 'Sedang ditinjau',
    hint: 'Admin sedang memeriksa ulang data dan keputusan sebelumnya.',
    cls: 'bg-[#FBF6E3] text-[#805D20]',
    icon: <Clock className="w-4 h-4" />,
  },
  DITERIMA: {
    label: 'Diterima',
    hint: 'Keputusan awal dibatalkan. Cek status pengajuan/akun Anda.',
    cls: 'bg-[#E7F6EC] text-[#0B6E3D]',
    icon: <CheckCircle2 className="w-4 h-4" />,
  },
  DITOLAK: {
    label: 'Ditolak',
    hint: 'Keputusan awal tetap berlaku. Alasannya dikirim lewat WhatsApp; hubungi Admin bila perlu penjelasan.',
    cls: 'bg-[#FBEAE7] text-[#A32B2B]',
    icon: <XCircle className="w-4 h-4" />,
  },
};

/** Kartu "Banding saya": status banding yang pernah diajukan pengguna (GET /appeals). Tidak tampil bila kosong. */
export const MyAppealsCard: React.FC = () => {
  const [items, setItems] = useState<MyAppealDto[] | null>(null);

  useEffect(() => {
    if (!getAuthToken()) return;
    asakitaApi
      .myAppeals()
      .then((r) => setItems([...r].sort((a, b) => b.createdAt.localeCompare(a.createdAt))))
      .catch(() => setItems([]));
  }, []);

  if (!items || items.length === 0) return null;
  const open = items.filter((a) => a.status === 'DIAJUKAN' || a.status === 'DITINJAU').length;

  return (
    <div className="bg-white rounded-2xl border border-[#E5EBE7] p-3.5">
      <div className="flex items-center gap-2.5 mb-2.5">
        <span className="w-8 h-8 rounded-xl bg-[#F3EEFA] text-[#5B3F8C] flex items-center justify-center">
          <Scale className="w-4 h-4" />
        </span>
        <div className="flex-1">
          <p className="text-xs font-extrabold text-[#182B23]">Banding saya</p>
          <p className="text-[10.5px] text-[#65736C]">
            {open > 0 ? `${open} banding masih diproses` : 'Semua banding sudah diputuskan'}
          </p>
        </div>
      </div>
      <ul className="space-y-2">
        {items.slice(0, 5).map((a) => {
          const st = STATUS[a.status] ?? STATUS.DIAJUKAN;
          return (
            <li key={a.id} className="rounded-xl bg-[#F8FAF9] p-3">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[11.5px] font-bold text-[#182B23]">{APPEAL_TYPE_LABEL[a.type] ?? a.type}</p>
                <span className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${st.cls}`}>
                  {st.icon}
                  {st.label}
                </span>
              </div>
              <p className="text-[10.5px] text-[#65736C] mt-1">
                Diajukan {fmtDateTime(a.createdAt)}
                {a.decidedAt ? ` • diputuskan ${fmtDateTime(a.decidedAt)}` : ''}
              </p>
              <p className="text-[10.5px] text-[#3C4A43] mt-1">
                {a.awaitingReviewer && a.status === 'DIAJUKAN'
                  ? 'Menunggu Admin peninjau yang tersedia (tenggat dijeda sementara).'
                  : st.hint}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
