import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  FileCheck2,
  MapPin,
  Minus,
  Plus,
  RefreshCw,
  Shield,
} from 'lucide-react';
import { GiftBox3D, WarningTriangle3D } from '../components/Illustrations';
import { ErrorAlert, ModalSheet, TopHeader } from '../components/ui/Primitives';
import { DistrictDto } from '../api/asakitaApi';
import { ApiError } from '../api/client';
import { DISTRICTS } from '../data/mockData';
import { AidItem, PickupMethod, ScreenId, UrgencyLevel, UserProfile } from '../types/asakita';

export interface RequestDraft {
  item: AidItem;
  familyCount: number;
  qtyRequested?: number;
  vulnerableCount?: number;
  urgency: UrgencyLevel;
  reason: string;
  district: string;
  pickupMethod: PickupMethod;
  docAttached: boolean;
  attachmentFile?: File | null;
  indicativeScore?: number | null;
}

const SENSITIVE_PATTERN = /\b(nik|ktp|rekening|pin|alamat lengkap|rt\s*\d+|rw\s*\d+|ibu\s+siti)\b/i;

export const RequestDetailScreen: React.FC<{
  draft: RequestDraft;
  onChange: (patch: Partial<RequestDraft>) => void;
  forceSensitiveModal?: boolean;
  onCloseSensitiveModal?: () => void;
  onBack: () => void;
  onNext: () => void;
}> = ({
  draft,
  onChange,
  forceSensitiveModal = false,
  onCloseSensitiveModal,
  onBack,
  onNext,
}) => {
  const [sensitiveModal, setSensitiveModal] = useState(forceSensitiveModal);
  const [reasonErr, setReasonErr] = useState<string | null>(null);

  useEffect(() => {
    setSensitiveModal(forceSensitiveModal);
  }, [forceSensitiveModal]);

  const handleNext = () => {
    if (SENSITIVE_PATTERN.test(draft.reason)) {
      setSensitiveModal(true);
      return;
    }
    if (draft.reason.trim().length < 20) {
      setReasonErr('Alasan singkat minimal 20 karakter sesuai syarat kurasi.');
      return;
    }
    setReasonErr(null);
    onNext();
  };

  return (
    <div className="flex-1 bg-[#F7F9F8] flex flex-col relative">
      <TopHeader title="Detail Kebutuhan" rightText="1/3" onBack={onBack} />

      <div className="flex-1 p-4 space-y-3.5 overflow-y-auto">
        <div className="bg-white rounded-2xl p-3.5 border border-[#E5EBE7] flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#EAF6EF] flex items-center justify-center shrink-0">
            <GiftBox3D size={38} />
          </div>
          <div>
            <p className="text-xs font-extrabold text-[#16221B]">{draft.item.name}</p>
            <p className="text-[11px] text-[#5B6E63]">{draft.item.detailDesc}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-3.5 border border-[#E5EBE7] space-y-2">
          <p className="text-xs font-bold text-[#25372C]">Jumlah Tanggungan Keluarga</p>
          <div className="flex items-center justify-between bg-[#F7F9F8] rounded-xl p-1.5 border border-[#E1E8E4]">
            <button
              type="button"
              onClick={() => onChange({ familyCount: Math.max(1, draft.familyCount - 1) })}
              className="w-8 h-8 rounded-lg bg-white border border-[#D4E2D9] flex items-center justify-center text-[#16221B] cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="text-xs font-extrabold text-[#16221B]">{draft.familyCount} jiwa</span>
            <button
              type="button"
              onClick={() => onChange({ familyCount: Math.min(12, draft.familyCount + 1) })}
              className="w-8 h-8 rounded-lg bg-[#147A42] text-white flex items-center justify-center cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-3.5 border border-[#E5EBE7] space-y-2">
          <p className="text-xs font-bold text-[#25372C]">Urgensi Kebutuhan</p>
          <div className="grid grid-cols-3 gap-2">
            {(['Mendesak', 'Mingguan', 'Reguler'] as UrgencyLevel[]).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => onChange({ urgency: u })}
                className={`py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  draft.urgency === u
                    ? 'bg-[#147A42] text-white shadow-2xs'
                    : 'bg-[#F4F7F5] text-[#4C5F54] border border-[#E1E8E4]'
                }`}
              >
                {u}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-3.5 border border-[#E5EBE7] space-y-1.5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-[#25372C]">Alasan singkat (20–160 karakter)</p>
            <span className="text-[10.5px] font-semibold text-[#6E8075]">
              {draft.reason.length}/160
            </span>
          </div>
          <textarea
            rows={3}
            maxLength={160}
            value={draft.reason}
            onChange={(e) => {
              setReasonErr(null);
              onChange({ reason: e.target.value });
            }}
            className="w-full p-2.5 rounded-xl border border-[#DCE3DF] text-xs font-medium leading-relaxed focus:outline-none focus:border-[#147A42]"
          />
          {reasonErr && <p className="text-[11px] font-bold text-[#DC2626]">{reasonErr}</p>}
        </div>

        <div className="rounded-xl bg-[#EEF8F2] border border-[#CFE3D6] p-3">
          <p className="text-xs font-extrabold text-[#147A42]">Tips Sitr • Hindari data sensitif</p>
          <p className="text-[11px] text-[#355A45] mt-0.5 leading-relaxed">
            Cukup sebutkan kebutuhan pangan/barang, tanpa menyebut nama lengkap atau masalah
            pribadi.
          </p>
        </div>
      </div>

      <div className="p-4 bg-white border-t border-[#E5EBE7]">
        <button
          type="button"
          onClick={handleNext}
          className="w-full py-3.5 rounded-xl bg-[#147A42] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer"
        >
          <span>Lanjut Dokumen &amp; Lokasi</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      <ModalSheet
        open={sensitiveModal}
        onClose={() => {
          setSensitiveModal(false);
          onCloseSensitiveModal?.();
        }}
      >
        <div className="flex flex-col items-center text-center space-y-3">
          <WarningTriangle3D size={60} />
          <h3 className="text-base font-extrabold text-[#16221B]">Mohon Jaga Martabat Anda</h3>
          <p className="text-xs text-[#55695E] leading-relaxed">
            Terdeteksi informasi sensitif / nama pribadi pada deskripsi. Cukup tuliskan barang yang
            dibutuhkan untuk menjaga privasi Sitr.
          </p>
          <button
            type="button"
            onClick={() => {
              setSensitiveModal(false);
              onCloseSensitiveModal?.();
            }}
            className="w-full py-3 rounded-xl bg-[#147A42] text-white font-bold text-sm cursor-pointer"
          >
            Perbaiki Deskripsi
          </button>
        </div>
      </ModalSheet>
    </div>
  );
};

export const RequestDocsScreen: React.FC<{
  draft: RequestDraft;
  districts?: DistrictDto[];
  onChange: (patch: Partial<RequestDraft>) => void;
  forceUploadError?: boolean;
  onClearUploadError?: () => void;
  onBack: () => void;
  onNext: () => Promise<void> | void;
}> = ({
  draft,
  districts = [],
  onChange,
  forceUploadError = false,
  onClearUploadError,
  onBack,
  onNext,
}) => {
  const [uploadErr, setUploadErr] = useState(forceUploadError);
  const [previewErr, setPreviewErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setUploadErr(forceUploadError);
  }, [forceUploadError]);

  const districtNames =
    districts.length > 0 ? districts.map((d) => `${d.name} (${d.regency})`) : DISTRICTS;

  const pickupOptions: { id: PickupMethod; title: string; desc: string }[] = [
    {
      id: 'masjid',
      title: 'Titik Masjid Al-Amanah',
      desc: 'Radius 400m dari titik lokasi • Aman',
    },
    {
      id: 'kurir',
      title: 'Kurir Relawan',
      desc: 'Pengantaran khusus lansia/disabilitas',
    },
    {
      id: 'alamat',
      title: 'OIK Sambungkan Alamat Tepat',
      desc: 'Alamat tidak tampil ke Donatur (Sitr)',
    },
  ];

  return (
    <div className="flex-1 bg-[#F7F9F8] flex flex-col">
      <TopHeader title="Berkas & Lokasi" rightText="2/3" onBack={onBack} />

      <div className="flex-1 p-4 space-y-3.5 overflow-y-auto">
        <h2 className="text-[17px] font-extrabold text-[#16221B]">Titik aman, privasi nyaman.</h2>

        {uploadErr ? (
          <div className="space-y-2">
            <ErrorAlert
              title="Gagal mengunggah berkas"
              message="Format harus PDF/JPG, maksimal 5 MB."
            />
            <button
              type="button"
              onClick={() => {
                setUploadErr(false);
                onClearUploadError?.();
                onChange({ docAttached: true });
              }}
              className="w-full py-2.5 rounded-xl bg-white border border-[#DCE3DF] text-xs font-bold text-[#16221B] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Coba Lagi</span>
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-2xl p-3 border border-[#CFE3D6] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#EAF6EF] text-[#147A42] flex items-center justify-center shrink-0">
                <FileCheck2 className="w-4.5 h-4.5" />
              </div>
              <div>
                <p className="text-xs font-extrabold text-[#16221B]">
                  {draft.attachmentFile ? draft.attachmentFile.name : 'Surat / bukti masjid.pdf'}
                </p>
                <p className="text-[10.5px] text-[#147A42] font-semibold">
                  {draft.attachmentFile
                    ? `${Math.max(1, Math.round(draft.attachmentFile.size / 1024))} KB • siap diunggah`
                    : 'Opsional • atau pilih berkas PDF/JPG'}
                </p>
              </div>
            </div>
            <label className="text-[11px] font-bold text-[#147A42] hover:underline cursor-pointer shrink-0">
              <span>{draft.attachmentFile ? 'Ganti' : 'Pilih'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,application/pdf"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  onChange({ attachmentFile: file, docAttached: Boolean(file) });
                }}
              />
            </label>
          </div>
        )}

        {previewErr && <ErrorAlert title="Pratinjau Ditolak" message={previewErr} />}

        <div>
          <label className="block text-[11px] font-bold text-[#25372C] mb-1">Kecamatan</label>
          <div className="relative">
            <select
              value={draft.district}
              onChange={(e) => onChange({ district: e.target.value })}
              className="w-full appearance-none px-3 py-2.5 rounded-xl bg-white border border-[#DCE3DF] text-xs font-bold text-[#16221B] focus:outline-none focus:border-[#147A42]"
            >
              {districtNames.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-[#5F7267] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-bold text-[#25372C]">Pilih titik terima</p>
          {pickupOptions.map((opt) => {
            const selected = draft.pickupMethod === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange({ pickupMethod: opt.id })}
                className={`w-full p-3 rounded-2xl border text-left flex items-start gap-3 transition cursor-pointer ${
                  selected
                    ? 'bg-[#EAF6EF] border-[#147A42]'
                    : 'bg-white border-[#E5EBE7]'
                }`}
              >
                <span
                  className={`w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center shrink-0 ${
                    selected ? 'border-[#147A42] bg-[#147A42]' : 'border-[#B4C4BA]'
                  }`}
                >
                  {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                </span>
                <div>
                  <p className="text-xs font-extrabold text-[#16221B]">{opt.title}</p>
                  <p className="text-[10.5px] text-[#5B6E63] mt-0.5">{opt.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-4 bg-white border-t border-[#E5EBE7]">
        <button
          type="button"
          disabled={loading}
          onClick={async () => {
            if (uploadErr) return;
            setPreviewErr(null);
            setLoading(true);
            try {
              await onNext();
            } catch (err) {
              setPreviewErr(err instanceof ApiError ? err.message : 'Gagal memuat pratinjau.');
            } finally {
              setLoading(false);
            }
          }}
          className={`w-full py-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-60 ${
            uploadErr ? 'bg-[#DC2626] text-white' : 'bg-[#147A42] text-white'
          }`}
        >
          <span>
            {loading
              ? 'Memeriksa Pratinjau...'
              : uploadErr
              ? 'Perbaiki Berkas Sebelum Lanjut'
              : 'Pratinjau Profil Sitr'}
          </span>
          {!uploadErr && !loading && <ArrowRight className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
};

export const RequestPreviewScreen: React.FC<{
  user: UserProfile;
  draft: RequestDraft;
  monthlyQuotaUsed: number;
  onBack: () => void;
  onConfirmSubmit: () => Promise<void> | void;
}> = ({ user, draft, monthlyQuotaUsed, onBack, onConfirmSubmit }) => {
  const [agreed, setAgreed] = useState(true);
  const [confirmModal, setConfirmModal] = useState(false);
  const [submitErr, setSubmitErr] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  return (
    <div className="flex-1 bg-[#F7F9F8] flex flex-col relative">
      <TopHeader title="Pratinjau Sitr" rightText="3/3" onBack={onBack} />

      <div className="flex-1 p-4 space-y-3.5 overflow-y-auto">
        <div>
          <h2 className="text-[17px] font-extrabold text-[#16221B]">Inilah yang Donatur lihat.</h2>
          <p className="text-[11px] text-[#5B6E63] mt-0.5">
            Identitas lengkap hanya digunakan kurator, tidak tampil ke publik.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#CFE3D6] asakita-card-shadow space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#147A42] text-white font-extrabold text-xs flex items-center justify-center">
              {user.initials.replace(/\./g, '')}
            </div>
            <div>
              <p className="text-sm font-extrabold text-[#16221B]">Ibu {user.initials}</p>
              <p className="text-[11px] text-[#5B6E63] flex items-center gap-1">
                <MapPin className="w-3 h-3 text-[#147A42]" />
                <span>{draft.district}</span>
              </p>
            </div>
          </div>

          <div className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#EAF6EF] text-[#147A42] text-[11px] font-bold">
            {draft.item.name} • {draft.familyCount} anggota keluarga
            {typeof draft.indicativeScore === 'number' ? ` • Skor Indikatif ${draft.indicativeScore}` : ''}
          </div>

          <p className="text-xs text-[#304539] leading-relaxed bg-[#F7F9F8] p-3 rounded-xl">
            "{draft.reason}"
          </p>

          {submitErr && <ErrorAlert title="Pengajuan Gagal Dikirim" message={submitErr} />}

          <div className="rounded-xl bg-[#EEF8F2] p-3 flex items-start gap-2">
            <Shield className="w-4 h-4 text-[#147A42] shrink-0 mt-0.5" />
            <div>
              <p className="text-[11px] font-bold text-[#147A42]">Foto &amp; alamat terlindungi</p>
              <p className="text-[10.5px] text-[#355A45] mt-0.5">
                Kurator telah menyetujui. Hanya inisial &amp; kecamatan yang tampil ke Donatur.
              </p>
            </div>
          </div>
        </div>

        <label className="flex items-start gap-2.5 p-3 rounded-xl bg-white border border-[#E5EBE7] cursor-pointer">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-0.5 accent-[#147A42] w-4 h-4"
          />
          <div>
            <p className="text-xs font-bold text-[#16221B]">Saya menyatakan data benar</p>
            <p className="text-[10.5px] text-[#5B6E63] mt-0.5">
              Informasi sesuai keadaan keluarga &amp; tidak menyalahi peruntukan.
            </p>
          </div>
        </label>
      </div>

      <div className="p-4 bg-white border-t border-[#E5EBE7]">
        <button
          type="button"
          disabled={!agreed}
          onClick={() => setConfirmModal(true)}
          className="w-full py-3.5 rounded-xl bg-[#147A42] disabled:opacity-50 text-white font-bold text-sm shadow-sm cursor-pointer"
        >
          Kirim Pengajuan
        </button>
      </div>

      <ModalSheet open={confirmModal} onClose={() => setConfirmModal(false)}>
        <div className="flex flex-col items-center text-center space-y-3">
          <GiftBox3D size={86} />
          <h3 className="text-base font-extrabold text-[#16221B]">Kirim Pengajuan Sekarang?</h3>
          <p className="text-xs text-[#55695E] leading-relaxed">
            Kuota akan menjadi {Math.min(2, monthlyQuotaUsed + 1)}/2. Pengajuan diperiksa kurator
            maksimal 24 jam.
          </p>
          <div className="w-full rounded-xl bg-[#EEF8F2] p-3 text-left">
            <p className="text-[11px] font-bold text-[#147A42]">Bantuan terlindungi</p>
            <p className="text-[10.5px] text-[#355A45] mt-0.5">
              Pengajuan tanpa memungut biaya apapun. Alamat dienkripsi untuk kurator.
            </p>
          </div>
          <div className="w-full space-y-2 pt-1">
            <button
              type="button"
              disabled={submitting}
              onClick={async () => {
                setSubmitErr(null);
                setSubmitting(true);
                try {
                  await onConfirmSubmit();
                  setConfirmModal(false);
                } catch (err) {
                  setConfirmModal(false);
                  setSubmitErr(
                    err instanceof ApiError ? err.message : 'Gagal mengirim pengajuan ke server.'
                  );
                } finally {
                  setSubmitting(false);
                }
              }}
              className="w-full py-3 rounded-xl bg-[#147A42] disabled:opacity-60 text-white font-bold text-sm cursor-pointer"
            >
              {submitting ? 'Mengirim Pengajuan...' : 'Ya, Kirim'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmModal(false)}
              className="w-full py-3 rounded-xl border border-[#DCE3DF] text-[#147A42] font-bold text-sm cursor-pointer"
            >
              Periksa Lagi
            </button>
          </div>
        </div>
      </ModalSheet>
    </div>
  );
};

export const RequestSubmittedScreen: React.FC<{
  requestId: string;
  draft: RequestDraft;
  onNavigate: (s: ScreenId) => void;
}> = ({ requestId, draft, onNavigate }) => {
  const pickupName =
    draft.pickupMethod === 'masjid'
      ? 'Titik Masjid Al-Amanah'
      : draft.pickupMethod === 'kurir'
      ? 'Kurir Relawan'
      : 'Alamat Tepat (Sitr)';

  return (
    <div className="flex-1 bg-[#F7F9F8] flex flex-col justify-between">
      <div className="asakita-gradient text-white rounded-b-[28px] pb-6 pt-1 px-2 text-center shadow-sm">
        <TopHeader title="Status Penyaluran" light onBack={() => onNavigate('home')} />
        <div className="flex flex-col items-center mt-1.5">
          <GiftBox3D size={86} />
          <h2 className="text-xl font-extrabold mt-1.5">Diajukan!</h2>
          <span className="mt-1.5 px-3 py-0.5 rounded-full bg-black/15 text-[10.5px] font-bold">
            {requestId} • Menunggu Kurasi Admin
          </span>
        </div>
      </div>

      <div className="p-4 space-y-3 my-auto">
        <div className="bg-white rounded-2xl p-3.5 border border-[#E5EBE7] asakita-card-shadow">
          <p className="text-xs font-extrabold text-[#16221B]">Pengajuan Anda tersimpan</p>
          <p className="text-[11.5px] text-[#55695E] mt-1">
            {draft.item.name} • {draft.familyCount} anggota keluarga • {pickupName}
          </p>
        </div>

        <div className="bg-[#EEF8F2] rounded-2xl p-3.5 border border-[#CFE3D6]">
          <p className="text-xs font-extrabold text-[#147A42]">Kurasi maksimal 24 jam</p>
          <p className="text-[11.5px] text-[#355A45] mt-1 leading-relaxed">
            Notifikasi dikirim saat lolos kurasi, beserta status kuota.
          </p>
        </div>
      </div>

      <div className="p-4 space-y-2 bg-white border-t border-[#E5EBE7]">
        <button
          type="button"
          onClick={() => onNavigate('track')}
          className="w-full py-3 rounded-xl bg-[#147A42] text-white font-bold text-sm cursor-pointer"
        >
          Lacak Status
        </button>
        <button
          type="button"
          onClick={() => onNavigate('history')}
          className="w-full py-3 rounded-xl border border-[#DCE3DF] text-[#147A42] font-bold text-sm cursor-pointer"
        >
          Riwayat Pengajuan
        </button>
      </div>
    </div>
  );
};
