import React, { useState } from 'react';
import {
  Users,
  ChevronRight,
  Edit3,
  Lock,
  LogOut,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { CheckBadge3D, GiftBox3D, HeartLock3D } from '../components/Illustrations';
import { BottomNav, ErrorAlert, ModalSheet, ToggleSwitch, TopHeader } from '../components/ui/Primitives';
import { DistrictDto } from '../api/asakitaApi';
import { HelpCenterCard } from '../components/HelpCenter';
import { ApiError } from '../api/client';
import { DISTRICTS } from '../data/mockData';
import { AuditLogEntry, ScreenId, UserProfile } from '../types/asakita';

export const ProfileScreen: React.FC<{
  user: UserProfile;
  monthlyQuotaUsed: number;
  completedCount: number;
  auditLogs: AuditLogEntry[];
  onToggleLargeText: (v: boolean) => void;
  onOpenAuditHistory?: () => void;
  onRequestDeletion?: () => Promise<void> | void;
  onNavigate: (s: ScreenId) => void;
  onLogout: () => void;
  onQuickApply: () => void;
}> = ({
  user,
  monthlyQuotaUsed,
  completedCount,
  auditLogs,
  onToggleLargeText,
  onOpenAuditHistory,
  onRequestDeletion,
  onNavigate,
  onLogout,
  onQuickApply,
}) => {
  const [auditModal, setAuditModal] = useState(false);
  const [deleteModal, setDeleteModal] = useState(false);
  const [deleteErr, setDeleteErr] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  return (
    <div className="flex-1 bg-[#F7F9F8] flex flex-col relative">
      <div className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-3.5">
        <div className="bg-white rounded-2xl p-3.5 border border-[#E5EBE7] asakita-card-shadow flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-[#147A42] text-white font-extrabold text-xs flex items-center justify-center">
              {user.initials.replace(/\./g, '')}
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-[#16221B]">{user.fullName}</h2>
              <p className="text-[11px] text-[#5B6E63]">{user.phone}</p>
              <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full bg-[#EAF6EF] text-[#147A42] text-[10px] font-extrabold">
                <ShieldCheck className="w-3 h-3" /> Terverifikasi Kurator
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('edit-profile')}
            className="text-xs font-bold text-[#147A42] flex items-center gap-1 cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit Data</span>
          </button>
        </div>

        <div className="asakita-gradient rounded-2xl p-3.5 text-white flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-extrabold">{user.maskedSlug}</p>
            <p className="text-[10.5px] text-white/80 mt-0.5">Identitas Terbatas (Sitr)</p>
          </div>
          <Lock className="w-4.5 h-4.5 text-white/90" />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="bg-[#EDF8F1] rounded-2xl p-3 border border-[#D5ECDD]">
            <div className="flex items-center justify-between">
              <p className="text-xl font-extrabold text-[#147A42]">{completedCount}</p>
              <GiftBox3D size={36} />
            </div>
            <p className="text-[11px] font-semibold text-[#4B5D53] mt-1">Bantuan Selesai</p>
          </div>
          <div className="bg-[#EFF6FF] rounded-2xl p-3 border border-[#D7E6FD]">
            <div className="flex items-center justify-between">
              <p className="text-xl font-extrabold text-[#1D4ED8]">{user.priorityScore}</p>
              <HeartLock3D size={36} />
            </div>
            <p className="text-[11px] font-semibold text-[#4B5D53] mt-1">Skor Prioritas</p>
          </div>
          <div className="bg-[#FFFBEB] rounded-2xl p-3 border border-[#FDE68A]">
            <div className="flex items-center justify-between">
              <p className="text-xl font-extrabold text-[#B45309]">{monthlyQuotaUsed} / 2</p>
              <HeartLock3D size={36} />
            </div>
            <p className="text-[11px] font-semibold text-[#4B5D53] mt-1">Pengajuan Aktif (maks. 2)</p>
          </div>
          <div className="bg-white rounded-2xl p-3 border border-[#E5EBE7]">
            <div className="flex items-center justify-between">
              <p className="text-xl font-extrabold text-[#16221B]">Aa+</p>
              <CheckBadge3D size={36} />
            </div>
            <p className="text-[11px] font-semibold text-[#4B5D53] mt-1">
              Teks Besar 125% {user.largeTextMode ? 'ON' : 'OFF'}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-3.5 border border-[#E5EBE7] flex items-center justify-between">
          <div>
            <p className="text-xs font-extrabold text-[#16221B]">Teks besar • 125%</p>
            <p className="text-[10.5px] text-[#5E7166]">Perbesar ukuran huruf agar lebih nyaman</p>
          </div>
          <ToggleSwitch
            checked={user.largeTextMode}
            onChange={onToggleLargeText}
            label="Teks Besar 125%"
          />
        </div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={() => onNavigate('org-members')}
            className="w-full bg-white rounded-2xl p-3.5 border border-[#E5EBE7] flex items-center gap-3 text-left hover:border-[#0B6E3D] cursor-pointer"
          >
            <span className="w-9 h-9 rounded-xl bg-[#EAF2FB] text-[#284D71] flex items-center justify-center shrink-0">
              <Users className="w-4.5 h-4.5" />
            </span>
            <span className="flex-1">
              <span className="block text-xs font-extrabold text-[#182B23]">Anggota Organisasi</span>
              <span className="block text-[10.5px] text-[#65736C]">Undang CP Operasional & atur izinnya</span>
            </span>
            <ChevronRight className="w-4 h-4 text-[#65736C]" />
          </button>
          <HelpCenterCard role="penerima" />
          <button
            type="button"
            onClick={() => {
              onOpenAuditHistory?.();
              setAuditModal(true);
            }}
            className="w-full bg-white rounded-2xl p-3.5 border border-[#E5EBE7] flex items-center justify-between text-left hover:border-[#147A42] cursor-pointer"
          >
            <div>
              <p className="text-xs font-extrabold text-[#16221B]">Riwayat Data (UU PDP)</p>
              <p className="text-[10.5px] text-[#5E7166]">Transparansi akses &amp; penghapusan akun</p>
            </div>
            <ChevronRight className="w-4 h-4 text-[#6B7E73]" />
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="w-full bg-[#FEF2F2] rounded-2xl p-3.5 border border-[#FECACA] text-[#DC2626] font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar</span>
          </button>
        </div>
      </div>

      <BottomNav active="profile" onNavigate={onNavigate} onQuickApply={onQuickApply} />

      <ModalSheet
        open={auditModal}
        onClose={() => setAuditModal(false)}
        title="Riwayat Data (UU PDP)"
        position="bottom"
      >
        <div className="space-y-3">
          <p className="text-xs text-[#5B6E63]">Untuk transparansi akses data pribadi.</p>
          <div className="space-y-2">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="p-3 rounded-xl bg-[#F7F9F8] border border-[#E5EBE7] space-y-0.5"
              >
                <p className="text-xs font-extrabold text-[#147A42]">{log.title}</p>
                <p className="text-[11px] text-[#355A45]">{log.description}</p>
              </div>
            ))}
          </div>
          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={() => setAuditModal(false)}
              className="w-full py-3 rounded-xl bg-[#147A42] text-white font-bold text-sm cursor-pointer"
            >
              Tutup Riwayat
            </button>
            <button
              type="button"
              onClick={() => {
                setAuditModal(false);
                setDeleteModal(true);
              }}
              className="w-full py-3 rounded-xl border border-[#FCA5A5] text-[#DC2626] font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Minta Hapus Akun</span>
            </button>
          </div>
        </div>
      </ModalSheet>

      <ModalSheet open={deleteModal} onClose={() => setDeleteModal(false)}>
        <div className="flex flex-col items-center text-center space-y-3">
          <HeartLock3D size={84} />
          <h3 className="text-base font-extrabold text-[#16221B]">Minta Hapus Akun?</h3>
          <p className="text-xs text-[#55695E] leading-relaxed">
            Pengajuan penghapusan data pribadi sesuai UU PDP. Riwayat penyaluran yang telah
            terpublikasi di statistik agregat tetap anonim.
          </p>
          <div className="w-full rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3 text-left">
            <p className="text-xs font-bold text-[#B91C1C]">Proses 72 jam (TO-09)</p>
            <p className="text-[11px] text-[#991B1B] mt-0.5">
              Notifikasi dikirim saat proses selesai.
            </p>
          </div>
          {deleteErr && <ErrorAlert title="Penghapusan Ditolak" message={deleteErr} />}
          <div className="w-full space-y-2 pt-1">
            <button
              type="button"
              disabled={deleting}
              onClick={async () => {
                setDeleteErr(null);
                if (!onRequestDeletion) {
                  setDeleteModal(false);
                  onNavigate('delete-done');
                  return;
                }
                setDeleting(true);
                try {
                  await onRequestDeletion();
                  setDeleteModal(false);
                  onNavigate('delete-done');
                } catch (err) {
                  setDeleteErr(
                    err instanceof ApiError ? err.message : 'Gagal mengajukan penghapusan akun.'
                  );
                } finally {
                  setDeleting(false);
                }
              }}
              className="w-full py-3 rounded-xl bg-[#DC2626] disabled:opacity-60 text-white font-bold text-sm cursor-pointer"
            >
              {deleting ? 'Mengirim...' : 'Ya, Ajukan Penghapusan'}
            </button>
            <button
              type="button"
              onClick={() => setDeleteModal(false)}
              className="w-full py-3 rounded-xl border border-[#DCE3DF] text-[#45584D] font-bold text-sm cursor-pointer"
            >
              Batal
            </button>
          </div>
        </div>
      </ModalSheet>
    </div>
  );
};

export const EditProfileScreen: React.FC<{
  user: UserProfile;
  districts?: DistrictDto[];
  onSave: (patch: Partial<UserProfile>) => Promise<void> | void;
  onBack: () => void;
}> = ({ user, districts = [], onSave, onBack }) => {
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone);
  const [districtId, setDistrictId] = useState(
    user.districtId || districts[0]?.id || 'DEV-CIBIRU'
  );
  const [district, setDistrict] = useState(user.district);
  const [agreed, setAgreed] = useState(true);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreed) return;
    const initials = fullName
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase() + '.')
      .join('');
    setSaving(true);
    try {
      await onSave({
        fullName: fullName.trim() || user.fullName,
        initials: initials || user.initials,
        phone: phone.trim() || user.phone,
        district,
        districtId,
      });
      onBack();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex-1 bg-white flex flex-col">
      <TopHeader title="Edit Data Pribadi" onBack={onBack} />
      <form onSubmit={handleSubmit} className="flex-1 p-4 space-y-3.5 flex flex-col justify-between">
        <div className="space-y-3.5">
          <div>
            <label className="block text-[11px] font-bold text-[#2B3D32] mb-1">Nama Lengkap</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-[#DCE3DF] text-xs font-semibold focus:outline-none focus:border-[#147A42]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#2B3D32] mb-1">No. WhatsApp</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-[#DCE3DF] text-xs font-semibold focus:outline-none focus:border-[#147A42]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#2B3D32] mb-1">Kecamatan</label>
            <select
              value={districts.length > 0 ? districtId : district}
              onChange={(e) => {
                if (districts.length > 0) {
                  const found = districts.find((d) => d.id === e.target.value);
                  setDistrictId(e.target.value);
                  if (found) setDistrict(`${found.name}, ${found.regency}`);
                } else {
                  setDistrict(e.target.value);
                }
              }}
              className="w-full px-3 py-2.5 rounded-xl border border-[#DCE3DF] text-xs font-semibold focus:outline-none focus:border-[#147A42]"
            >
              {districts.length > 0
                ? districts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.regency})
                    </option>
                  ))
                : DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
            </select>
          </div>

          <div className="rounded-xl bg-[#EEF8F2] border border-[#CFE3D6] p-3">
            <p className="text-xs font-extrabold text-[#147A42]">Mengapa sedikit?</p>
            <p className="text-[11px] text-[#355A45] mt-0.5 leading-relaxed">
              Kami hanya menyimpan data minimal untuk verifikasi agar privasi terjaga.
            </p>
          </div>

          <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F8FAF9] border border-[#E5EBE7] cursor-pointer">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-0.5 accent-[#147A42] w-4 h-4"
            />
            <div>
              <p className="text-xs font-bold text-[#16221B]">Persetujuan perubahan data</p>
              <p className="text-[10.5px] text-[#5B6E63] mt-0.5">
                Data baru hanya untuk verifikasi kurator, bukan untuk Donatur.
              </p>
            </div>
          </label>
        </div>

        <button
          type="submit"
          disabled={!agreed || saving}
          className="w-full py-3.5 rounded-xl bg-[#147A42] disabled:opacity-50 text-white font-bold text-sm shadow-sm cursor-pointer"
        >
          {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
        </button>
      </form>
    </div>
  );
};

export const DeleteDoneScreen: React.FC<{ onBackHome: () => void }> = ({ onBackHome }) => (
  <div className="flex-1 bg-white flex flex-col justify-between px-6 py-9">
    <div className="flex flex-col items-center text-center my-auto space-y-3.5">
      <HeartLock3D size={120} />
      <h2 className="text-xl font-extrabold text-[#16221B]">Permintaan Diterima</h2>
      <span className="px-3 py-1 rounded-full bg-[#EAF6EF] text-[#147A42] text-xs font-extrabold">
        #HAP-872 • Diproses 2 x 24 jam
      </span>
      <p className="text-xs text-[#55695E]">Anda akan menerima konfirmasi melalui WhatsApp.</p>
      <div className="w-full rounded-xl bg-[#F5F8F6] border border-[#E5EBE7] p-3.5 text-left">
        <p className="text-[11px] text-[#355A45] leading-relaxed">
          Data operasional dihapus sesuai ketentuan, audit log immutable tetap disimpan dengan
          pseudonimisasi sesuai kewajiban hukum.
        </p>
      </div>
    </div>

    <button
      type="button"
      onClick={onBackHome}
      className="w-full py-3.5 rounded-xl bg-[#147A42] text-white font-bold text-sm cursor-pointer"
    >
      Kembali ke Beranda
    </button>
  </div>
);
