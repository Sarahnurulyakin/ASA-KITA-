import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Clock, FileUp, Loader2, Mail, ShieldCheck, UserMinus, UserPlus, Users } from 'lucide-react';
import { asakitaApi, DelegablePermission, OrganizationCurrentDto, OrgMemberDto } from '../api/asakitaApi';
import { ApiError, getAuthToken, uploadFileTwoStep } from '../api/client';
import { errorText } from '../api/labels';
import { ErrorAlert, ModalSheet, TopHeader } from '../components/ui/Primitives';

/* ------------------------------------------------------------------ Label */

const PERMISSION_INFO: Record<DelegablePermission, { label: string; hint: string }> = {
  KELOLA_PENGAJUAN: { label: 'Kelola pengajuan', hint: 'Membuat & memperbaiki pengajuan bantuan' },
  KELOLA_PENERIMAAN: { label: 'Kelola penerimaan', hint: 'Mengonfirmasi barang yang diterima' },
  SETUJUI_ONGKIR: { label: 'Setujui ongkir', hint: 'Menyetujui atau menolak biaya kurir' },
};
const ALL_PERMS = Object.keys(PERMISSION_INFO) as DelegablePermission[];

const STATUS_INFO: Record<string, { label: string; cls: string }> = {
  DIUNDANG: { label: 'Diundang', cls: 'bg-[#EAF2FB] text-[#284D71]' },
  MENUNGGU_VERIFIKASI: { label: 'Menunggu verifikasi', cls: 'bg-[#FBF6E3] text-[#805D20]' },
  PERLU_REVISI: { label: 'Perlu perbaikan', cls: 'bg-[#FFF4EA] text-[#C2410C]' },
  TERVERIFIKASI: { label: 'Aktif', cls: 'bg-[#E7F6EC] text-[#0B6E3D]' },
  NONAKTIF: { label: 'Nonaktif', cls: 'bg-[#F3F4F2] text-[#65736C]' },
  DITOLAK: { label: 'Ditolak', cls: 'bg-[#FBEAE7] text-[#A32B2B]' },
};

const DEACTIVATE_REASONS = [
  { code: 'TIDAK_AKTIF_LAGI', label: 'Sudah tidak aktif di organisasi' },
  { code: 'PINDAH_TUGAS', label: 'Pindah tugas / domisili' },
  { code: 'SALAH_UNDANG', label: 'Salah mengundang nomor' },
  { code: 'LAINNYA', label: 'Alasan lain' },
];

const initials = (n: string | null) =>
  (n ?? '?')
    .replace(/[()]/g, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('') || '?';

/** Undangan yang belum diterima: BE mengirim nama placeholder "(undangan belum diterima)". */
const pendingInvite = (m: OrgMemberDto) => m.status === 'DIUNDANG' && (!m.name || m.name.startsWith('('));

const maskWa = (wa?: string | null) => (wa ? `${wa.slice(0, 6)}••••${wa.slice(-3)}` : null);

/* ------------------------------------------------- Layar anggota organisasi */

export const OrgMembersScreen: React.FC<{
  onBack: () => void;
  onLeftOrganization?: () => void;
  onCompleteDocs?: () => void;
}> = ({ onBack, onLeftOrganization, onCompleteDocs }) => {
  const [org, setOrg] = useState<OrganizationCurrentDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [phone, setPhone] = useState('');
  const [position, setPosition] = useState('');
  const [permEdit, setPermEdit] = useState<{ member: OrgMemberDto; perms: DelegablePermission[] } | null>(null);
  const [deactivate, setDeactivate] = useState<{ member: OrgMemberDto | 'me'; reason: string } | null>(null);
  const [handover, setHandover] = useState<{ member: OrgMemberDto; challenge: string | null; otp: string } | null>(null);

  // FR-119: CP Utama menyerahkan perannya sendiri; server meminta OTP ulang (step-up) bila perlu.
  const doHandover = () => {
    if (!handover) return;
    const h = handover;
    void run(async () => {
      if (h.challenge) await asakitaApi.stepUpVerify(h.challenge, h.otp.trim());
      try {
        await asakitaApi.primaryTransfer(h.member.membershipId);
      } catch (e) {
        if (!h.challenge && e instanceof ApiError && e.code === 'STEP_UP_REQUIRED') {
          const c = await asakitaApi.stepUpRequest();
          setHandover({ ...h, challenge: c.otpChallengeId });
          throw new Error('Demi keamanan, masukkan kode OTP yang baru dikirim ke WhatsApp Anda.');
        }
        throw e;
      }
      setHandover(null);
    }, `${h.member.name} sekarang CP Utama. Anda menjadi CP Operasional.`);
  };

  const load = useCallback(async () => {
    try {
      setOrg(await asakitaApi.getCurrentOrganization());
      setError(null);
    } catch (e) {
      setError(errorText(e));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const run = async (fn: () => Promise<void>, ok: string) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      setNotice(ok);
      await load();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const isPrimary = org?.myMembership.role === 'PRIMARY';
  const members = (org?.members ?? []).filter((m) => m.status !== 'NONAKTIF');
  const inactive = (org?.members ?? []).filter((m) => m.status === 'NONAKTIF');
  const phoneValid = /^(\+?62|0)[1-9][0-9]{7,12}$/.test(phone.replace(/[\s-]/g, ''));

  return (
    <div className="flex-1 bg-[#FAF3EA] flex flex-col relative">
      <TopHeader title="Anggota Organisasi" onBack={onBack} />
      <div className="flex-1 overflow-y-auto p-4 pb-28 space-y-3.5">
        <div className="rounded-[20px] bg-white p-4">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-[14px] bg-[#E7F6EC] text-[#0B6E3D] flex items-center justify-center">
              <Users className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[13.5px] font-bold text-[#182B23] truncate">{org?.name ?? 'Memuat…'}</p>
              <p className="text-[11px] text-[#65736C]">
                {members.length} anggota aktif/diundang · Anda {isPrimary ? 'CP Utama' : 'CP Operasional'}
              </p>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-[10.5px] leading-snug">
            <div className="rounded-[14px] bg-[#F8FAF9] p-2.5">
              <p className="font-bold text-[#0B6E3D]">CP Utama</p>
              <p className="text-[#65736C] mt-0.5">Penanggung jawab. Mengundang anggota & mengatur izin.</p>
            </div>
            <div className="rounded-[14px] bg-[#F8FAF9] p-2.5">
              <p className="font-bold text-[#284D71]">CP Operasional</p>
              <p className="text-[#65736C] mt-0.5">Membantu harian sesuai izin yang diberikan CP Utama.</p>
            </div>
          </div>
        </div>

        {error && <ErrorAlert title="Gagal" message={error} />}
        {org && ['DIUNDANG', 'PERLU_REVISI'].includes(org.myMembership.status) && (
          <div className="rounded-[18px] bg-[#FBF6E3] p-3.5">
            <p className="text-[12px] font-bold text-[#182B23]">
              {org.myMembership.status === 'PERLU_REVISI' ? 'Admin meminta perbaikan berkas Anda' : 'Berkas verifikasi Anda belum dikirim'}
            </p>
            <p className="text-[10.5px] text-[#65736C] mt-0.5">Unggah KTP & surat penunjukan agar Admin bisa memverifikasi Anda.</p>
            <button
              type="button"
              onClick={onCompleteDocs}
              className="mt-2.5 h-10 px-4 rounded-[14px] bg-[#0B6E3D] text-white text-[11.5px] font-bold cursor-pointer"
            >
              Lengkapi berkas
            </button>
          </div>
        )}
        {notice && (
          <div className="rounded-[16px] bg-[#E7F6EC] p-3 flex gap-2 text-[11.5px] text-[#0B6E3D]">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{notice}</span>
          </div>
        )}

        {isPrimary && (
          <button
            type="button"
            onClick={() => {
              setInviteOpen(true);
              setNotice(null);
            }}
            className="w-full h-[54px] rounded-[14px] bg-[#0B6E3D] text-white text-[13px] font-bold flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99]"
          >
            <UserPlus className="w-4.5 h-4.5" /> Undang CP Operasional
          </button>
        )}

        {!org && !error ? (
          <div className="flex justify-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-[#0B6E3D]" />
          </div>
        ) : (
          <ul className="space-y-2.5">
            {members.map((m) => {
              const st = STATUS_INFO[m.status] ?? { label: m.status, cls: 'bg-[#F3F4F2] text-[#65736C]' };
              const isMe = m.membershipId === org?.myMembership.id;
              return (
                <li key={m.membershipId} className="rounded-[20px] bg-white p-3.5">
                  <div className="flex items-start gap-3">
                    <span
                      className={`w-11 h-11 rounded-[14px] flex items-center justify-center text-[13px] font-bold shrink-0 ${
                        m.role === 'PRIMARY' ? 'bg-[#0B6E3D] text-white' : 'bg-[#EAF2FB] text-[#284D71]'
                      }`}
                    >
                      {pendingInvite(m) ? <Mail className="w-5 h-5" /> : initials(m.name)}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-bold text-[#182B23] truncate">
                        {pendingInvite(m) ? 'Menunggu undangan diterima' : m.name}{' '}
                        {isMe && <span className="text-[#65736C] font-semibold">(Anda)</span>}
                      </p>
                      <p className="text-[11px] text-[#65736C]">
                        {m.role === 'PRIMARY' ? 'CP Utama' : 'CP Operasional'}
                        {m.positionTitle ? ` · ${m.positionTitle}` : ''}
                        {maskWa(m.whatsapp) ? ` · ${maskWa(m.whatsapp)}` : ''}
                      </p>
                      <div className="flex flex-wrap gap-1.5 mt-1.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${st.cls}`}>{st.label}</span>
                        {m.status === 'DIUNDANG' && m.inviteExpiresAt && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#F8FAF9] text-[#65736C] flex items-center gap-1">
                            <Clock className="w-3 h-3" /> berlaku s/d{' '}
                            {new Date(m.inviteExpiresAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {m.role === 'OPERATIONAL' && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {m.permissions.length === 0 ? (
                        <span className="text-[10.5px] text-[#65736C]">Belum diberi izin apa pun.</span>
                      ) : (
                        m.permissions.map((p) => (
                          <span key={p} className="px-2 py-1 rounded-[10px] bg-[#F8FAF9] text-[10.5px] font-semibold text-[#182B23] flex items-center gap-1">
                            <ShieldCheck className="w-3 h-3 text-[#0B6E3D]" />
                            {PERMISSION_INFO[p as DelegablePermission]?.label ?? p}
                          </span>
                        ))
                      )}
                    </div>
                  )}

                  {isPrimary && m.role === 'OPERATIONAL' && (
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          setPermEdit({
                            member: m,
                            perms: m.permissions.filter((p): p is DelegablePermission => ALL_PERMS.includes(p as DelegablePermission)),
                          })
                        }
                        className="flex-1 h-10 rounded-[14px] bg-[#E7F6EC] text-[#0B6E3D] text-[11.5px] font-bold cursor-pointer disabled:opacity-50"
                      >
                        Atur izin
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setDeactivate({ member: m, reason: DEACTIVATE_REASONS[0].code })}
                        className="h-10 px-3.5 rounded-[14px] bg-[#FBEAE7] text-[#A32B2B] text-[11.5px] font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <UserMinus className="w-3.5 h-3.5" /> {m.status === 'DIUNDANG' ? 'Batalkan' : 'Nonaktifkan'}
                      </button>
                    </div>
                  )}
                  {isPrimary && m.role === 'OPERATIONAL' && m.status === 'TERVERIFIKASI' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setHandover({ member: m, challenge: null, otp: '' })}
                      className="mt-2 w-full h-10 rounded-[14px] bg-white border border-[#E3E8E4] text-[#182B23] text-[11.5px] font-bold cursor-pointer disabled:opacity-50"
                    >
                      Jadikan CP Utama
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {inactive.length > 0 && (
          <p className="text-[10.5px] text-[#65736C] px-1">
            {inactive.length} anggota nonaktif: {inactive.map((m) => m.name).join(', ')}
          </p>
        )}

        {org && !isPrimary && (
          <button
            type="button"
            onClick={() => setDeactivate({ member: 'me', reason: DEACTIVATE_REASONS[0].code })}
            className="w-full h-11 rounded-[14px] bg-white text-[#A32B2B] text-[12px] font-bold cursor-pointer"
          >
            Keluar dari organisasi
          </button>
        )}
        {isPrimary && (
          <p className="text-[10.5px] text-[#65736C] px-1 leading-relaxed">
            Ingin menyerahkan peran CP Utama? Pilih "Jadikan CP Utama" pada anggota yang sudah terverifikasi. Anda akan
            diminta OTP ulang demi keamanan. Bila CP Utama sudah tidak bisa dihubungi, anggota lain dapat meminta bantuan
            Admin lewat Pusat Bantuan.
          </p>
        )}
      </div>

      {/* Undang */}
      <ModalSheet open={inviteOpen} onClose={() => setInviteOpen(false)} title="Undang CP Operasional" position="bottom">
        <p className="text-[11.5px] text-[#65736C] -mt-1">
          Tautan undangan dikirim ke WhatsApp dan berlaku 7 hari. Penerima undangan perlu masuk/daftar dengan nomor yang
          sama, lalu mengunggah KTP & surat penunjukan untuk diverifikasi Admin.
        </p>
        <label className="block text-[11px] font-bold text-[#182B23] mt-4 mb-1">No. WhatsApp</label>
        <input
          inputMode="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="08xxxxxxxxxx"
          className="w-full h-12 px-3.5 rounded-[14px] bg-[#F8FAF9] border border-[#ECEFEA] text-[13px] outline-none focus:border-[#0B6E3D]"
        />
        <label className="block text-[11px] font-bold text-[#182B23] mt-3 mb-1">Jabatan (opsional)</label>
        <input
          value={position}
          onChange={(e) => setPosition(e.target.value)}
          placeholder="mis. Bendahara, Koordinator logistik"
          maxLength={60}
          className="w-full h-12 px-3.5 rounded-[14px] bg-[#F8FAF9] border border-[#ECEFEA] text-[13px] outline-none focus:border-[#0B6E3D]"
        />
        <button
          type="button"
          disabled={busy || !phoneValid || (position.trim().length > 0 && position.trim().length < 2)}
          onClick={() =>
            void run(async () => {
              await asakitaApi.inviteCp(phone.replace(/[\s-]/g, ''), position.trim() || undefined);
              setInviteOpen(false);
              setPhone('');
              setPosition('');
            }, 'Undangan terkirim lewat WhatsApp. Setelah diterima, atur izinnya di sini.')
          }
          className="mt-4 w-full h-[54px] rounded-[14px] bg-[#0B6E3D] disabled:opacity-50 text-white text-[13px] font-bold cursor-pointer"
        >
          {busy ? 'Mengirim…' : 'Kirim undangan'}
        </button>
      </ModalSheet>

      {/* Izin */}
      <ModalSheet open={!!permEdit} onClose={() => setPermEdit(null)} title={`Izin ${permEdit?.member.name ?? ''}`} position="bottom">
        <p className="text-[11.5px] text-[#65736C] -mt-1 mb-3">Pilih tugas yang boleh dikerjakan anggota ini.</p>
        <div className="space-y-2">
          {ALL_PERMS.map((p) => {
            const on = permEdit?.perms.includes(p) ?? false;
            return (
              <label
                key={p}
                className={`flex items-start gap-3 p-3 rounded-[16px] cursor-pointer ${on ? 'bg-[#E7F6EC]' : 'bg-[#F8FAF9]'}`}
              >
                <input
                  type="checkbox"
                  checked={on}
                  onChange={() =>
                    setPermEdit((pe) =>
                      pe ? { ...pe, perms: on ? pe.perms.filter((x) => x !== p) : [...pe.perms, p] } : pe
                    )
                  }
                  className="mt-0.5 accent-[#0B6E3D] w-4 h-4"
                />
                <span>
                  <span className="block text-[12px] font-bold text-[#182B23]">{PERMISSION_INFO[p].label}</span>
                  <span className="block text-[10.5px] text-[#65736C]">{PERMISSION_INFO[p].hint}</span>
                </span>
              </label>
            );
          })}
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            permEdit &&
            void run(async () => {
              await asakitaApi.setCpPermissions(permEdit.member.membershipId, permEdit.perms);
              setPermEdit(null);
            }, 'Izin anggota diperbarui.')
          }
          className="mt-4 w-full h-[54px] rounded-[14px] bg-[#0B6E3D] disabled:opacity-50 text-white text-[13px] font-bold cursor-pointer"
        >
          Simpan izin
        </button>
      </ModalSheet>

      {/* Serahkan peran CP Utama */}
      <ModalSheet open={!!handover} onClose={() => setHandover(null)} title="Jadikan CP Utama?">
        <p className="text-[11.5px] text-[#65736C] -mt-1 mb-3 leading-relaxed">
          {handover?.member.name} akan menjadi CP Utama dengan semua izin. Anda menjadi CP Operasional dan tidak lagi
          bisa mengundang atau mengatur anggota. Tindakan ini tercatat.
        </p>
        {handover?.challenge && (
          <label className="block mb-3">
            <span className="block text-[11.5px] font-bold text-[#182B23] mb-1.5">Kode OTP dari WhatsApp</span>
            <input
              inputMode="numeric"
              autoFocus
              value={handover.otp}
              onChange={(e) => setHandover((h) => (h ? { ...h, otp: e.target.value.replace(/\D/g, '').slice(0, 8) } : h))}
              className="w-full h-11 px-3 rounded-[14px] bg-[#F8FAF9] border border-[#ECEFEA] text-[14px] tracking-[0.3em] font-semibold"
            />
          </label>
        )}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setHandover(null)}
            className="flex-1 h-11 rounded-[14px] bg-[#F3F4F2] text-[12px] font-bold cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={busy || (!!handover?.challenge && (handover.otp.length < 4))}
            onClick={doHandover}
            className="flex-1 h-11 rounded-[14px] bg-[#0B6E3D] disabled:opacity-50 text-white text-[12px] font-bold cursor-pointer"
          >
            {handover?.challenge ? 'Verifikasi & serahkan' : 'Ya, serahkan'}
          </button>
        </div>
      </ModalSheet>

      {/* Nonaktifkan / keluar */}
      <ModalSheet open={!!deactivate} onClose={() => setDeactivate(null)} title={deactivate?.member === 'me' ? 'Keluar dari organisasi?' : 'Nonaktifkan anggota?'}>
        <p className="text-[11.5px] text-[#65736C] -mt-1 mb-3">
          {deactivate?.member === 'me'
            ? 'Anda tidak bisa lagi mengurus pengajuan organisasi ini. CP Utama bisa mengundang Anda kembali.'
            : 'Anggota tidak bisa lagi mengakses organisasi. Anda bisa mengundangnya kembali kapan saja.'}
        </p>
        <select
          value={deactivate?.reason}
          onChange={(e) => setDeactivate((d) => (d ? { ...d, reason: e.target.value } : d))}
          className="w-full h-11 px-3 rounded-[14px] bg-[#F8FAF9] border border-[#ECEFEA] text-[12.5px]"
        >
          {DEACTIVATE_REASONS.map((r) => (
            <option key={r.code} value={r.code}>
              {r.label}
            </option>
          ))}
        </select>
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => setDeactivate(null)}
            className="flex-1 h-11 rounded-[14px] bg-[#F3F4F2] text-[12px] font-bold cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (!deactivate) return;
              const target = deactivate.member;
              void run(async () => {
                await asakitaApi.deactivateCp(target === 'me' ? 'me' : target.membershipId, deactivate.reason);
                setDeactivate(null);
                if (target === 'me') onLeftOrganization?.();
              }, target === 'me' ? 'Anda telah keluar dari organisasi.' : 'Anggota dinonaktifkan.');
            }}
            className="flex-1 h-11 rounded-[14px] bg-[#DC2626] disabled:opacity-50 text-white text-[12px] font-bold cursor-pointer"
          >
            Ya, lanjutkan
          </button>
        </div>
      </ModalSheet>
    </div>
  );
};

/* ------------------------------------------------------ Terima undangan CP */

type InviteStep = 'intro' | 'docs' | 'done';

const fileType = (f: File) =>
  (f.type === 'application/pdf' ? 'application/pdf' : f.type === 'image/png' ? 'image/png' : 'image/jpeg') as
    | 'application/pdf'
    | 'image/png'
    | 'image/jpeg';

const FilePick: React.FC<{ label: string; hint: string; file: File | null; onPick: (f: File | null) => void }> = ({
  label,
  hint,
  file,
  onPick,
}) => (
  <label className={`block rounded-[18px] p-3.5 cursor-pointer border-2 border-dashed ${file ? 'border-[#16A34A] bg-[#E7F6EC]' : 'border-[#D9E2DC] bg-white'}`}>
    <span className="flex items-center gap-3">
      <span className="w-10 h-10 rounded-[12px] bg-[#F8FAF9] text-[#0B6E3D] flex items-center justify-center">
        {file ? <CheckCircle2 className="w-5 h-5" /> : <FileUp className="w-5 h-5" />}
      </span>
      <span className="min-w-0">
        <span className="block text-[12.5px] font-bold text-[#182B23]">{label}</span>
        <span className="block text-[10.5px] text-[#65736C] truncate">{file ? file.name : hint}</span>
      </span>
    </span>
    <input
      type="file"
      accept="image/jpeg,image/png,application/pdf"
      className="hidden"
      onChange={(e) => onPick(e.target.files?.[0] ?? null)}
    />
  </label>
);

export const AcceptInvitationScreen: React.FC<{
  /** null = melanjutkan unggah berkas untuk keanggotaan yang sudah diterima (tanpa token). */
  token: string | null;
  onLogin: () => void;
  onRegister: () => void;
  onFinished: () => Promise<void> | void;
  onDismiss: () => void;
}> = ({ token, onLogin, onRegister, onFinished, onDismiss }) => {
  const loggedIn = !!getAuthToken();
  const [step, setStep] = useState<InviteStep>('intro');
  const [membershipId, setMembershipId] = useState<string | null>(null);
  const [ktp, setKtp] = useState<File | null>(null);
  const [surat, setSurat] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Undangan sudah diterima sebelumnya (mis. halaman di-refresh di langkah berkas): lanjutkan dari keanggotaan saya.
  useEffect(() => {
    if (!loggedIn) return;
    asakitaApi
      .me()
      .then((me) => {
        const m = me.cpMembership;
        if (m && m.role === 'OPERATIONAL' && (m.status === 'DIUNDANG' || m.status === 'PERLU_REVISI')) {
          setMembershipId(m.id);
          setStep('docs');
        }
      })
      .catch(() => undefined);
  }, [loggedIn]);

  const accept = async () => {
    if (!token) return;
    setBusy(true);
    setError(null);
    try {
      const r = await asakitaApi.acceptInvitation(token);
      setMembershipId(r.membershipId);
      setStep('docs');
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const submitDocs = async () => {
    if (!membershipId || !ktp || !surat) return;
    setBusy(true);
    setError(null);
    try {
      await uploadFileTwoStep({ file: ktp, contentType: fileType(ktp), kind: 'KTP', subjectType: 'CP', subjectId: membershipId });
      await uploadFileTwoStep({ file: surat, contentType: fileType(surat), kind: 'SURAT_CP', subjectType: 'CP', subjectId: membershipId });
      await asakitaApi.submitMyMembership();
      setStep('done');
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };


  return (
    <div className="flex-1 bg-[#FAF3EA] flex flex-col">
      <TopHeader title="Undangan CP Operasional" onBack={step === 'done' ? undefined : onDismiss} />
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
        <div className="flex gap-1.5">
          {(['intro', 'docs', 'done'] as InviteStep[]).map((s, i) => (
            <span
              key={s}
              className={`h-1.5 flex-1 rounded-full ${['intro', 'docs', 'done'].indexOf(step) >= i ? 'bg-[#0B6E3D]' : 'bg-[#E3E8E4]'}`}
            />
          ))}
        </div>

        {error && <ErrorAlert title="Tidak berhasil" message={error} />}

        {step === 'intro' && (
          <div className="rounded-[24px] bg-white p-5">
            <span className="w-12 h-12 rounded-[16px] bg-[#E7F6EC] text-[#0B6E3D] flex items-center justify-center">
              <Mail className="w-6 h-6" />
            </span>
            <h2 className="text-[18px] font-bold text-[#182B23] mt-3">Anda diundang menjadi CP Operasional</h2>
            <p className="text-[12px] text-[#65736C] mt-1.5 leading-relaxed">
              CP Utama sebuah organisasi penerima mengundang Anda untuk membantu mengurus bantuan: membuat pengajuan,
              menerima barang, atau menyetujui ongkir, sesuai izin yang diberikan.
            </p>
            <ol className="mt-4 space-y-2 text-[11.5px] text-[#182B23]">
              {['Masuk atau daftar dengan nomor WhatsApp yang diundang', 'Terima undangan', 'Unggah KTP & surat penunjukan', 'Tunggu verifikasi Admin (maks. 24 jam kerja)'].map(
                (t, i) => (
                  <li key={t} className="flex gap-2.5 items-start">
                    <span className="w-5 h-5 rounded-full bg-[#F8FAF9] text-[10px] font-bold flex items-center justify-center shrink-0">{i + 1}</span>
                    {t}
                  </li>
                )
              )}
            </ol>
            {loggedIn ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void accept()}
                className="mt-5 w-full h-[54px] rounded-[14px] bg-[#0B6E3D] disabled:opacity-50 text-white text-[13px] font-bold cursor-pointer"
              >
                {busy ? 'Memproses…' : 'Terima undangan'}
              </button>
            ) : (
              <div className="mt-5 space-y-2">
                <button
                  type="button"
                  onClick={onLogin}
                  className="w-full h-[54px] rounded-[14px] bg-[#0B6E3D] text-white text-[13px] font-bold cursor-pointer"
                >
                  Saya sudah punya akun — Masuk
                </button>
                <button
                  type="button"
                  onClick={onRegister}
                  className="w-full h-12 rounded-[14px] bg-[#E7F6EC] text-[#0B6E3D] text-[12.5px] font-bold cursor-pointer"
                >
                  Belum punya akun — Daftar
                </button>
                <p className="text-[10.5px] text-[#65736C] text-center">Gunakan nomor WhatsApp yang menerima undangan.</p>
              </div>
            )}
          </div>
        )}

        {step === 'docs' && (
          <div className="rounded-[24px] bg-white p-5 space-y-3">
            <div>
              <h2 className="text-[17px] font-bold text-[#182B23]">Lengkapi berkas verifikasi</h2>
              <p className="text-[11.5px] text-[#65736C] mt-1">
                Undangan diterima. Admin perlu memastikan Anda memang ditunjuk organisasi. Berkas dienkripsi dan hanya
                dibuka Admin yang berwenang.
              </p>
            </div>
            <FilePick label="Foto KTP" hint="JPG/PNG/PDF, terbaca jelas" file={ktp} onPick={setKtp} />
            <FilePick label="Surat penunjukan CP" hint="Ditandatangani CP Utama / pengurus" file={surat} onPick={setSurat} />
            <button
              type="button"
              disabled={busy || !ktp || !surat}
              onClick={() => void submitDocs()}
              className="w-full h-[54px] rounded-[14px] bg-[#0B6E3D] disabled:opacity-50 text-white text-[13px] font-bold cursor-pointer"
            >
              {busy ? 'Mengunggah…' : 'Kirim untuk verifikasi'}
            </button>
          </div>
        )}

        {step === 'done' && (
          <div className="rounded-[24px] bg-white p-5 text-center">
            <span className="mx-auto w-14 h-14 rounded-full bg-[#E7F6EC] text-[#0B6E3D] flex items-center justify-center">
              <CheckCircle2 className="w-7 h-7" />
            </span>
            <h2 className="text-[18px] font-bold text-[#182B23] mt-3">Berkas terkirim</h2>
            <p className="text-[12px] text-[#65736C] mt-1.5">
              Admin akan memverifikasi Anda maksimal 24 jam kerja. Hasilnya dikirim lewat WhatsApp.
            </p>
            <button
              type="button"
              onClick={() => void onFinished()}
              className="mt-5 w-full h-[54px] rounded-[14px] bg-[#0B6E3D] text-white text-[13px] font-bold cursor-pointer"
            >
              Ke beranda
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
