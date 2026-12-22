import React, { useEffect, useState } from 'react';
import { ContactAdminLink } from '../components/HelpCenter';
import {
  ArrowRight,
  Camera,
  Check,
  ChevronDown,
  Delete,
  Eye,
  EyeOff,
  FileCheck2,
  MapPin,
  Search,
  Shield,
  Sparkles,
} from 'lucide-react';
import {
  AsakitaShieldLogo,
  CheckBadge3D,
  HeartLock3D,
  WarningTriangle3D,
} from '../components/Illustrations';
import { ErrorAlert, ModalSheet, ToggleSwitch, TopHeader } from '../components/ui/Primitives';
import { asakitaApi, DistrictDto, OrgCategoryDto } from '../api/asakitaApi';
import { ApiError } from '../api/client';
import { DISTRICTS } from '../data/mockData';
import { ScreenId, UserRole } from '../types/asakita';
import { SHOW_OTP_INBOX } from '../components/DevOtpInbox';

interface RegisterProps {
  role: 'penerima' | 'donatur';
  setRole: (r: 'penerima' | 'donatur') => void;
  fullName: string;
  setFullName: (v: string) => void;
  phone: string;
  setPhone: (v: string) => void;
  district: string;
  districtId?: string;
  districts?: DistrictDto[];
  setDistrict: (v: string, id?: string) => void;
  forceValidationError?: boolean;
  onClearError?: () => void;
  onBack: () => void;
  onSubmit: (payload: {
    password: string;
    districtId: string;
    ageConfirmed: boolean;
  }) => Promise<void> | void;
}

export const RegisterScreen: React.FC<RegisterProps> = ({
  role,
  setRole,
  fullName,
  setFullName,
  phone,
  setPhone,
  district,
  districtId,
  districts = [],
  setDistrict,
  forceValidationError = false,
  onClearError,
  onBack,
  onSubmit,
}) => {
  // UX-01 & UX-02: semua nilai awal kosong, persetujuan opt-in eksplisit
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [consent, setConsent] = useState(false);
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [districtModal, setDistrictModal] = useState(false);
  const [districtQuery, setDistrictQuery] = useState('');
  const [tempDistrict, setTempDistrict] = useState(district);
  const [tempDistrictId, setTempDistrictId] = useState(
    districtId || districts[0]?.id || 'DEV-CIBIRU'
  );
  const [localError, setLocalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const initials = fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase() + '.')
    .join('');

  const showErr = forceValidationError || Boolean(localError);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim() || !/^(?=.*[A-Za-z])(?=.*\d).{8,72}$/.test(password)) {
      setLocalError('Lengkapi nama, nomor WhatsApp, dan sandi minimal 8 karakter (huruf & angka).');
      return;
    }
        if (phone.length < 10 || phone.length > 13) {
      setLocalError('Nomor WhatsApp harus 10 sampai 13 digit angka.');
      return;
    }
    if (!consent) {
      setLocalError('Persetujuan UU PDP diperlukan untuk melanjutkan.');
      return;
    }
    if (!ageConfirmed) {
      setLocalError('Pernyataan usia minimal 18 tahun diperlukan untuk melanjutkan.');
      return;
    }
    setLocalError(null);
    onClearError?.();
    setSubmitting(true);
    try {
      const resolvedDistrictId =
        districtId ||
        districts.find((d) => d.name === district || `${d.name}, ${d.regency}` === district)?.id ||
        districts[0]?.id ||
        'DEV-CIBIRU';
      await onSubmit({ password, districtId: resolvedDistrictId, ageConfirmed });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Gagal mendaftar. Periksa koneksi backend.';
      setLocalError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const districtOptions =
    districts.length > 0
      ? districts.map((d) => ({ id: d.id, label: `${d.name} (${d.regency})` }))
      : DISTRICTS.map((d) => ({ id: 'DEV-CIBIRU', label: d }));

  const filteredDistricts = districtOptions.filter((d) =>
    d.label.toLowerCase().includes(districtQuery.toLowerCase())
  );

  return (
    <div className="flex-1 bg-white flex flex-col relative">
      <TopHeader title="Daftar Akun" rightText="1/3" onBack={onBack} />

      <form onSubmit={handleSubmit} className="flex-1 p-4 space-y-3 overflow-y-auto">
        {showErr && (
          <ErrorAlert
            title="Pendaftaran belum lengkap"
            message={
              localError ??
              'Nomor sudah terdaftar. Gunakan nomor lain atau masuk ke akun yang ada.'
            }
          />
        )}

        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F2F5F3] border border-[#E5EBE7]">
          {(['penerima', 'donatur'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                role === r
                  ? 'bg-white text-[#147A42] shadow-xs border border-[#D4E8DC]'
                  : 'text-[#617469]'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  role === r ? 'bg-[#147A42]' : 'bg-[#B7C6BD]'
                }`}
              />
              {r === 'penerima' ? 'Penerima' : 'Donatur'}
            </button>
          ))}
        </div>

        <div>
          <label className="block text-[11px] font-bold text-[#2B3D32] mb-1">Nama Lengkap</label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Nama lengkap sesuai KTP"
            className="w-full px-3 py-2.5 rounded-xl border border-[#DCE3DF] text-xs font-semibold focus:outline-none focus:border-[#147A42]"
          />
          {/* UX-01: pratinjau inisial hanya relevan untuk Donatur */}
          {role === 'donatur' && initials && (
            <p className="text-[10.5px] text-[#147A42] font-semibold mt-1">
              Tampilan Donatur: {initials}
            </p>
          )}
        </div>

        <div>
          <label className="block text-[11px] font-bold text-[#2B3D32] mb-1">No. WhatsApp</label>
          <input
              type="tel"
              inputMode="numeric"
              maxLength={13}
              value={phone}
              onChange={(e) => {
            // hanya angka, maksimal 13 digit
              setPhone(e.target.value.replace(/\D/g, '').slice(0, 13));
              onClearError?.();
              }}
            placeholder="Contoh: 081234567890"
            className={`w-full px-3 py-2.5 rounded-xl border text-xs font-semibold focus:outline-none ${
              forceValidationError
                ? 'border-[#EF4444] bg-[#FEF2F2]'
                : 'border-[#DCE3DF] focus:border-[#147A42]'
            }`}
          />
          {forceValidationError && (
            <p className="text-[10.5px] text-[#DC2626] font-semibold mt-1">
              {phone} • sudah terdaftar
            </p>
          )}
        </div>

        <div>
          <label className="block text-[11px] font-bold text-[#2B3D32] mb-1">
            Kecamatan / Wilayah Umum
          </label>
          <button
            type="button"
            onClick={() => {
              setTempDistrict(district);
              setDistrictModal(true);
            }}
            className="w-full px-3 py-2.5 rounded-xl border border-[#DCE3DF] text-xs font-semibold flex items-center justify-between text-left hover:border-[#147A42] cursor-pointer"
          >
            <span>{district}</span>
            <ChevronDown className="w-4 h-4 text-[#5F7267]" />
          </button>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-[#2B3D32] mb-1">Kata Sandi</label>
          <div className="relative">
            <input
              type={showPass ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 8 karakter (huruf & angka)"
              className="w-full px-3 py-2.5 pr-9 rounded-xl border border-[#DCE3DF] text-xs font-semibold focus:outline-none focus:border-[#147A42]"
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7E73] cursor-pointer"
            >
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <label
          className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer ${
            !consent && showErr
              ? 'bg-[#FEF2F2] border-[#FCA5A5]'
              : 'bg-[#F5FAF7] border-[#DCEADF]'
          }`}
        >
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-0.5 accent-[#147A42] w-4 h-4 rounded"
          />
          <div>
            <p className="text-[11px] font-bold text-[#16221B]">Persetujuan UU PDP</p>
            <p className="text-[10.5px] text-[#55695E] leading-relaxed mt-0.5">
              Saya menyetujui data pribadi saya diproses untuk verifikasi Admin (terenkripsi
              &amp; disamarkan ke Donatur), dan nomor WhatsApp saya dipakai penyedia WhatsApp
              pihak ketiga untuk mengirim OTP dan notifikasi.
            </p>
          </div>
        </label>

        {/* UX-02: pernyataan usia minimal 18 tahun (SKPL FR-008) */}
        <label
          className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer ${
            !ageConfirmed && showErr
              ? 'bg-[#FEF2F2] border-[#FCA5A5]'
              : 'bg-[#F5FAF7] border-[#DCEADF]'
          }`}
        >
          <input
            type="checkbox"
            checked={ageConfirmed}
            onChange={(e) => setAgeConfirmed(e.target.checked)}
            className="mt-0.5 accent-[#147A42] w-4 h-4 rounded"
          />
          <p className="text-[10.5px] text-[#55695E] leading-relaxed">
            Saya menyatakan berusia minimal 18 tahun.
          </p>
        </label>

        <button
          type="submit"
          disabled={submitting || !consent || !ageConfirmed}
          className="w-full py-3.5 rounded-xl bg-[#147A42] disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.99] transition cursor-pointer"
        >
          <span>{submitting ? 'Mengirim OTP...' : showErr ? 'Lengkapi & Coba Lagi' : 'Lanjut Verifikasi OTP'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      <ModalSheet
        open={districtModal}
        onClose={() => setDistrictModal(false)}
        title="Pilih Wilayah Anda"
        position="bottom"
      >
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#6B7E73] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={districtQuery}
              onChange={(e) => setDistrictQuery(e.target.value)}
              placeholder="Cari kecamatan... (Bandung & sekitarnya)"
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#F4F7F5] border border-[#DCE3DF] text-xs font-medium focus:outline-none focus:border-[#147A42]"
            />
          </div>

          <div className="space-y-1.5 max-h-52 overflow-y-auto">
            {filteredDistricts.map((item) => {
              const selected = tempDistrict === item.label || tempDistrictId === item.id;
              return (
                <button
                  key={`${item.id}-${item.label}`}
                  type="button"
                  onClick={() => {
                    setTempDistrict(item.label);
                    setTempDistrictId(item.id);
                  }}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-left text-xs font-bold flex items-center justify-between transition cursor-pointer ${
                    selected
                      ? 'bg-[#EAF6EF] border-[#147A42] text-[#0E5D32]'
                      : 'bg-white border-[#E5EBE7] text-[#283B30]'
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                      selected ? 'border-[#147A42] bg-[#147A42]' : 'border-[#BACAC0]'
                    }`}
                  >
                    {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              const first = districtOptions[0];
              if (first) {
                setTempDistrict(first.label);
                setTempDistrictId(first.id);
              }
            }}
            className="w-full py-2.5 rounded-xl border border-[#CFE3D6] text-[#147A42] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#F3FAF5] cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Gunakan Lokasi Wilayah Uji</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setDistrict(tempDistrict, tempDistrictId);
              setDistrictModal(false);
            }}
            className="w-full py-3 rounded-xl bg-[#147A42] text-white font-bold text-sm cursor-pointer"
          >
            Pilih Wilayah
          </button>
        </div>
      </ModalSheet>
    </div>
  );
};

export const OtpScreen: React.FC<{
  phone: string;
  otpChallengeId?: string | null;
  forceError?: boolean;
  onClearError?: () => void;
  onBack: () => void;
  onResend?: () => Promise<void> | void;
  onVerified: (code: string) => Promise<void> | void;
}> = ({ phone, otpChallengeId, forceError = false, onClearError, onBack, onResend, onVerified }) => {
  const [digits, setDigits] = useState<string[]>(forceError ? ['4', '8', '2', '1'] : ['', '', '', '']);
  const [seconds, setSeconds] = useState(45);
  const [attemptsLeft, setAttemptsLeft] = useState(5);
  const [otpError, setOtpError] = useState(forceError);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setOtpError(forceError);
    if (forceError) setDigits(['4', '8', '2', '1']);
  }, [forceError]);

  useEffect(() => {
    if (seconds <= 0) return;
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds]);

  const maskedPhone = phone.replace(/(\d{4}).*(\d{3,4})/, '$1-••••-$2');

  const handleKey = (val: string) => {
    setOtpError(false);
    setErrorMsg(null);
    onClearError?.();
    const next = [...digits];
    const emptyIdx = next.findIndex((d) => d === '');
    if (emptyIdx !== -1) {
      next[emptyIdx] = val;
      setDigits(next);
    }
  };

  const handleBackspace = () => {
    setOtpError(false);
    setErrorMsg(null);
    const next = [...digits];
    for (let i = 3; i >= 0; i--) {
      if (next[i] !== '') {
        next[i] = '';
        break;
      }
    }
    setDigits(next);
  };

  const handleVerify = async () => {
    const code = digits.join('');
    // UX-12: hapus blokir kode '0000'; validitas kode ditentukan oleh backend
    if (code.length < 4) {
      setOtpError(true);
      setAttemptsLeft((a) => Math.max(0, a - 1));
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await onVerified(code);
    } catch (err) {
      setOtpError(true);
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
        const det = err.details as { attemptsLeft?: number } | null;
        if (typeof det?.attemptsLeft === 'number') {
          setAttemptsLeft(det.attemptsLeft);
        }
      } else {
        setErrorMsg('Verifikasi OTP gagal.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setSeconds(45);
    setOtpError(false);
    setErrorMsg(null);
    onClearError?.();
    setDigits(['', '', '', '']);
    try {
      await onResend?.();
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
      }
    }
  };

  return (
    <div className="flex-1 bg-white flex flex-col justify-between">
      <TopHeader title="Verifikasi OTP" rightText="2/3" onBack={onBack} />

      <div className="px-5 pt-4 pb-2 space-y-4">
        <div>
          <h2 className="text-[19px] font-extrabold text-[#16221B]">Satu langkah lebih aman.</h2>
          <p className="text-xs text-[#5B6E63] mt-1">
            Masukkan kode 4 digit yang dikirim ke WhatsApp{' '}
            <span className="font-bold text-[#16221B]">{maskedPhone}</span>
          </p>
          {SHOW_OTP_INBOX && otpChallengeId && (
            <p className="text-[10.5px] text-[#147A42] font-semibold mt-1">
              Mode uji coba: kode OTP muncul di kotak "WA simulasi" di pojok kiri bawah.
            </p>
          )}
        </div>

        <div className="grid grid-cols-4 gap-3 pt-1">
          {digits.map((d, idx) => (
            <div
              key={idx}
              className={`h-14 rounded-xl border-2 flex items-center justify-center text-2xl font-extrabold ${
                otpError
                  ? 'border-[#EF4444] bg-[#FEF2F2] text-[#DC2626]'
                  : d
                  ? 'border-[#147A42] bg-[#F4FAF6] text-[#16221B]'
                  : 'border-[#DCE3DF] bg-white text-[#8FA197]'
              }`}
            >
              {d || (idx === digits.findIndex((x) => x === '') ? '|' : '')}
            </div>
          ))}
        </div>

        {otpError ? (
          <div className="space-y-2">
            <ErrorAlert
              title="Kode salah atau kadaluarsa"
              message={errorMsg ?? `Sisa ${attemptsLeft} percobaan. Minta kode baru untuk melanjutkan.`}
            />
            <button
              type="button"
              onClick={handleResend}
              className="text-xs font-bold text-[#147A42] underline cursor-pointer"
            >
              Kirim Ulang Kode Baru
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#697B70]">
              {seconds > 0
                ? `Kirim ulang 00:${seconds.toString().padStart(2, '0')}`
                : 'Belum menerima kode?'}
            </span>
            {seconds === 0 && (
              <button
                type="button"
                onClick={handleResend}
                className="font-bold text-[#147A42] cursor-pointer"
              >
                Kirim Ulang
              </button>
            )}
          </div>
        )}

        <button
          type="button"
          disabled={submitting}
          onClick={handleVerify}
          className="w-full py-3.5 rounded-xl bg-[#147A42] disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer"
        >
          <span>{submitting ? 'Memverifikasi...' : otpError ? 'Coba Kode Baru' : 'Verifikasi'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      <div className="bg-[#F2F5F3] border-t border-[#E5EBE7] p-3 grid grid-cols-3 gap-2">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
          <button
            key={num}
            type="button"
            onClick={() => handleKey(num)}
            className="h-11 rounded-xl bg-white text-base font-bold text-[#16221B] active:bg-[#EAF6EF] shadow-2xs cursor-pointer"
          >
            {num}
          </button>
        ))}
        <div />
        <button
          type="button"
          onClick={() => handleKey('0')}
          className="h-11 rounded-xl bg-white text-base font-bold text-[#16221B] active:bg-[#EAF6EF] shadow-2xs cursor-pointer"
        >
          0
        </button>
        <button
          type="button"
          onClick={handleBackspace}
          aria-label="Hapus"
          className="h-11 rounded-xl bg-white flex items-center justify-center text-[#3D4F45] active:bg-[#EAF6EF] shadow-2xs cursor-pointer"
        >
          <Delete className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

export const KycScreen: React.FC<{
  role?: 'penerima' | 'donatur';
  orgCategories?: OrgCategoryDto[];
  anonymousMode: boolean;
  setAnonymousMode: (v: boolean) => void;
  forceBlurryModal?: boolean;
  onCloseBlurryModal?: () => void;
  onBack: () => void;
  onSubmit: (payload?: {
    orgName: string;
    categoryCode: string;
    categoryOther?: string;
    addressLine: string;
    positionTitle: string;
    description: string;
    ktpFile?: File | null;
    orgDocFile?: File | null;
    suratCpFile?: File | null;
  }) => Promise<void> | void;
}> = ({
  role = 'penerima',
  orgCategories = [],
  anonymousMode,
  setAnonymousMode,
  forceBlurryModal = false,
  onCloseBlurryModal,
  onBack,
  onSubmit,
}) => {
  const [blurryModal, setBlurryModal] = useState(forceBlurryModal);
  // UX-04: data organisasi dikosongkan
  const [orgName, setOrgName] = useState('');
  const [categoryCode, setCategoryCode] = useState(
    orgCategories[0]?.code || 'DAPUR_UMUM_POSKO'
  );
  const [categoryOther, setCategoryOther] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [positionTitle, setPositionTitle] = useState('');
  const [ktpFile, setKtpFile] = useState<File | null>(null);
  const [orgDocFile, setOrgDocFile] = useState<File | null>(null);
  const [suratCpFile, setSuratCpFile] = useState<File | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setBlurryModal(forceBlurryModal);
  }, [forceBlurryModal]);

  useEffect(() => {
    if (orgCategories.length > 0 && !categoryCode) {
      setCategoryCode(orgCategories[0].code);
    }
  }, [orgCategories, categoryCode]);

  const isOtherCategory = categoryCode === 'LAINNYA';

  /** Aturan sama dengan BE (CreateOrganizationDto) agar galat jelas sebelum dikirim. */
  const orgFieldError = (): string | null => {
    if (role !== 'penerima') return null;
    const name = orgName.trim();
    if (name.length < 3 || name.length > 150) return 'Nama organisasi minimal 3 karakter.';
    if (isOtherCategory) {
      const other = categoryOther.trim();
      if (other.length < 2 || other.length > 60) return 'Kategori "Lainnya": isi keterangan jenis organisasi (2–60 karakter).';
    }
    const addr = addressLine.trim();
    if (addr.length < 10 || addr.length > 300)
      return 'Alamat terlalu singkat. Tulis minimal 10 karakter, mis. nama jalan, nomor, RT/RW.';
    const pos = positionTitle.trim();
    if (pos.length < 2 || pos.length > 60) return 'Jabatan CP minimal 2 karakter.';
    return null;
  };

  // UX-04: tombol kirim hanya aktif bila semua data dan berkas nyata sudah terisi
  const canSubmit =
    role === 'donatur'
      ? Boolean(ktpFile)
      : Boolean(
          ktpFile &&
            orgDocFile &&
            suratCpFile &&
            orgName.trim() &&
            addressLine.trim() &&
            positionTitle.trim() &&
            (!isOtherCategory || categoryOther.trim())
        );

  const handleKycSubmit = async () => {
    if (!canSubmit) {
      setErrorMsg(
        isOtherCategory && !categoryOther.trim()
          ? 'Kategori "Lainnya": isi keterangan jenis organisasi.'
          : 'Lengkapi seluruh data dan berkas yang diwajibkan.'
      );
      return;
    }
    const fieldErr = orgFieldError();
    if (fieldErr) {
      setErrorMsg(fieldErr);
      return;
    }
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await onSubmit({
        orgName: orgName.trim(),
        categoryCode: categoryCode || 'DAPUR_UMUM_POSKO',
        categoryOther: isOtherCategory ? categoryOther.trim() : undefined,
        addressLine: addressLine.trim(),
        positionTitle: positionTitle.trim(),
        description: `Layanan masyarakat ${orgName}`,
        ktpFile,
        orgDocFile,
        suratCpFile,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
          ? err.message
          : 'Gagal mengirim verifikasi berkas.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 bg-white flex flex-col relative">
      <TopHeader title="Verifikasi Berkas" rightText="3/3" onBack={onBack} />

      <div className="flex-1 p-4 space-y-3 overflow-y-auto">
        <div>
          <h2 className="text-[19px] font-extrabold text-[#16221B]">Aman, hanya untuk Admin.</h2>
          <p className="text-xs text-[#5C7064] mt-0.5">
            Siapkan dokumen yang jelas. Identitas tidak tampil di kartu donatur.
          </p>
        </div>

        {errorMsg && <ErrorAlert title="Gagal Mengirim Verifikasi" message={errorMsg} />}

        <div className="flex flex-wrap gap-1.5">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EAF6EF] text-[#147A42] text-[10.5px] font-bold">
            <Check className="w-3 h-3" /> KTP Elektronik
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F2F5F3] text-[#45584D] text-[10.5px] font-semibold">
            <FileCheck2 className="w-3 h-3" /> Dokumen pendukung: Surat/Mitra/Masjid
          </span>
        </div>

        {role === 'penerima' && (
          <div className="space-y-2 rounded-2xl border border-[#E1E8E4] bg-[#F9FBFA] p-3">
            <p className="text-[11px] font-extrabold text-[#147A42]">Data Organisasi / Posko</p>
            <input
              type="text"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              placeholder="Nama Organisasi / Posko"
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCE3DF] text-xs font-semibold"
            />
            {orgCategories.length > 0 && (
              <select
                value={categoryCode}
                onChange={(e) => setCategoryCode(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCE3DF] text-xs font-semibold"
              >
                {orgCategories.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            )}
            {isOtherCategory && (
              <input
                type="text"
                value={categoryOther}
                onChange={(e) => setCategoryOther(e.target.value)}
                maxLength={60}
                placeholder="Keterangan kategori (mis. Rumah singgah)"
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCE3DF] text-xs font-semibold"
              />
            )}
            <input
              type="text"
              value={addressLine}
              onChange={(e) => setAddressLine(e.target.value)}
              placeholder="Alamat lengkap (mis. Jl. Cibiru Hilir No. 5, RT 02/RW 05)"
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCE3DF] text-xs font-semibold"
            />
            <input
              type="text"
              value={positionTitle}
              onChange={(e) => setPositionTitle(e.target.value)}
              placeholder="Jabatan CP (mis. Ketua Posko)"
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCE3DF] text-xs font-semibold"
            />
          </div>
        )}

        <div className="rounded-2xl border border-dashed border-[#A6D6B9] bg-[#F7FBF9] p-3.5 space-y-2">
          <div className="rounded-xl bg-gradient-to-br from-[#DCEAFE] via-[#EFF6FF] to-[#E0F2FE] border border-[#BFDBFE] p-3.5 text-[#1E3A8A]">
            <div className="flex items-center justify-between text-[9px] font-extrabold tracking-wider uppercase">
              <span>Republik Indonesia</span>
              <span>AES-256</span>
            </div>
            <p className="text-[11px] font-extrabold mt-0.5">KARTU TANDA PENDUDUK</p>
            {/* UX-04: tidak lagi menampilkan contoh NIK (SKPL FR-085: NIK tidak disimpan) */}
            <p className="text-xs font-bold mt-2">Foto KTP untuk verifikasi nama</p>
            <p className="text-[10.5px] text-[#3B5998] mt-1">
              {ktpFile ? `File dipilih: ${ktpFile.name}` : 'Belum ada berkas. NIK tidak disimpan.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-[#4F6358]">
            <label className="font-bold text-[#147A42] hover:underline cursor-pointer">
              <span>{ktpFile ? 'Ganti KTP' : 'Pilih KTP (JPG/PNG/PDF)'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,application/pdf"
                className="hidden"
                onChange={(e) => setKtpFile(e.target.files?.[0] ?? null)}
              />
            </label>
            {role === 'penerima' && (
              <>
                <label className="font-bold text-[#147A42] hover:underline cursor-pointer">
                  <span>{orgDocFile ? `✓ ${orgDocFile.name.slice(0, 12)}` : '+ Dok. Org'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,application/pdf"
                    className="hidden"
                    onChange={(e) => setOrgDocFile(e.target.files?.[0] ?? null)}
                  />
                </label>
                <label className="font-bold text-[#147A42] hover:underline cursor-pointer">
                  <span>{suratCpFile ? `✓ ${suratCpFile.name.slice(0, 12)}` : '+ Surat CP'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,application/pdf"
                    className="hidden"
                    onChange={(e) => setSuratCpFile(e.target.files?.[0] ?? null)}
                  />
                </label>
              </>
            )}
            {import.meta.env.DEV && (
              <button
                type="button"
                onClick={() => setBlurryModal(true)}
                className="font-bold text-[#D97706] hover:underline cursor-pointer"
              >
                Uji foto buram
              </button>
            )}
          </div>
        </div>

        {/* UX-04: mode anonim "Hamba Allah" khusus Donatur */}
        {role === 'donatur' && (
          <div className="rounded-xl border border-[#E1E8E4] bg-[#F9FBFA] p-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-extrabold text-[#16221B]">
                Mode Anonim: Hamba Allah{' '}
                <span className="text-[#147A42]">{anonymousMode ? 'ON' : 'OFF'}</span>
              </p>
              <p className="text-[10.5px] text-[#5C7064] mt-0.5">
                Opsional untuk Donatur. Anda dapat mengubahnya nanti.
              </p>
            </div>
            <ToggleSwitch
              checked={anonymousMode}
              onChange={setAnonymousMode}
              label="Mode Anonim Hamba Allah"
            />
          </div>
        )}

        <div className="rounded-xl bg-[#F2F5F3] px-3 py-2 flex items-center gap-2 text-[10.5px] text-[#4E6156]">
          <Shield className="w-3.5 h-3.5 text-[#147A42] shrink-0" />
          <span>
            Enkripsi AES &amp; masking • Persetujuan UU PDP • Audit log immutable
          </span>
        </div>

        <button
          type="button"
          disabled={submitting || !canSubmit}
          onClick={handleKycSubmit}
          className="w-full py-3.5 rounded-xl bg-[#147A42] disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer"
        >
          <Camera className="w-4 h-4" />
          <span>{submitting ? 'Mengunggah & Mengirim...' : 'Kirim Verifikasi'}</span>
        </button>
      </div>

      <ModalSheet
        open={blurryModal}
        onClose={() => {
          setBlurryModal(false);
          onCloseBlurryModal?.();
        }}
      >
        <div className="flex flex-col items-center text-center space-y-3">
          <WarningTriangle3D size={60} />
          <h3 className="text-base font-extrabold text-[#16221B]">Foto Berkas Kurang Jelas</h3>
          <p className="text-xs text-[#586C61] leading-relaxed">
            Pastikan tulisan KTP terlihat terang &amp; ukuran maksimal 5 MB. Foto hanya untuk
            verifikasi Admin.
          </p>
          <div className="w-full space-y-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setBlurryModal(false);
                onCloseBlurryModal?.();
              }}
              className="w-full py-3 rounded-xl bg-[#147A42] text-white font-bold text-sm cursor-pointer"
            >
              Foto Ulang
            </button>
            <button
              type="button"
              onClick={() => {
                setBlurryModal(false);
                onCloseBlurryModal?.();
              }}
              className="w-full py-3 rounded-xl border border-[#CFE3D6] text-[#147A42] font-bold text-sm cursor-pointer"
            >
              Pilih dari Galeri
            </button>
          </div>
        </div>
      </ModalSheet>
    </div>
  );
};

export const RegisterSuccessScreen: React.FC<{
  accountCode: string;
  onNavigate: (s: ScreenId) => void;
}> = ({ accountCode, onNavigate }) => (
  <div className="flex-1 bg-white flex flex-col justify-between px-6 py-7">
    <div className="flex flex-col items-center text-center my-auto space-y-3.5">
      <HeartLock3D size={128} />
      <h2 className="text-2xl font-extrabold text-[#147A42]">Terkirim!</h2>
      <span className="px-3 py-1 rounded-full bg-[#EAF6EF] text-[#147A42] text-xs font-extrabold">
        {accountCode}
      </span>

      <div className="w-full rounded-2xl border border-[#E2EAE5] bg-[#F8FAF9] p-3.5 text-left space-y-1">
        <p className="text-xs font-extrabold text-[#16221B]">Menunggu Verifikasi Admin</p>
        <p className="text-[11.5px] text-[#55695E] leading-relaxed">
          Pemeriksaan maksimal 24 jam. Notifikasi dikirim melalui WhatsApp.
        </p>
      </div>

      <div className="w-full rounded-2xl bg-[#EEF8F2] p-3.5 text-left">
        <p className="text-[11px] text-[#28533B] leading-relaxed">
          Berkas Anda aman. Donatur hanya melihat inisial dan kecamatan setelah pengajuan
          dikurasi.
        </p>
      </div>
    </div>

    <div className="space-y-2">
      <button
        type="button"
        onClick={() => onNavigate('public-dashboard')}
        className="w-full py-3.5 rounded-xl bg-[#147A42] text-white font-bold text-sm shadow-sm cursor-pointer"
      >
        Lihat Dasbor Publik
      </button>
      <button
        type="button"
        onClick={() => onNavigate('login')}
        className="w-full py-3 rounded-xl border border-[#DCE3DF] text-[#147A42] font-bold text-sm cursor-pointer"
      >
        Kembali ke Login
      </button>
    </div>
  </div>
);

export const LoginScreen: React.FC<{
  phone: string;
  forceLoginError?: boolean;
  forcePendingModal?: boolean;
  onClosePendingModal?: () => void;
  onLoginSubmit?: (phone: string, password: string) => Promise<{
    role: UserRole;
    stepUpRequired?: boolean;
    stepUpChallengeId?: string | null;
  }>;
  onStepUpSubmit?: (challengeId: string, code: string) => Promise<void>;
  onLoginSuccess: (role: UserRole) => void;
  onNavigate: (s: ScreenId) => void;
}> = ({
  phone,
  forceLoginError = false,
  forcePendingModal = false,
  onClosePendingModal,
  onLoginSubmit,
  onStepUpSubmit,
  onLoginSuccess,
  onNavigate,
}) => {
  // UX-03: kredensial awal dikosongkan
  const [identifier, setIdentifier] = useState(phone);
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loginError, setLoginError] = useState(forceLoginError);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingModal, setPendingModal] = useState(forcePendingModal);
  const [submitting, setSubmitting] = useState(false);
  const [stepUpModal, setStepUpModal] = useState<{ challengeId: string } | null>(null);
  const [stepUpCode, setStepUpCode] = useState('');
  const [stepUpErr, setStepUpErr] = useState<string | null>(null);

  useEffect(() => {
    setLoginError(forceLoginError);
  }, [forceLoginError]);

  useEffect(() => {
    setPendingModal(forcePendingModal);
  }, [forcePendingModal]);

  const executeLogin = async (loginPhone: string, loginPass: string) => {
    if (!loginPhone.trim() || loginPass.length < 8) {
      setLoginError(true);
      setErrorMessage('Periksa nomor WhatsApp atau kata sandi Anda.');
      return;
    }
    setLoginError(false);
    setErrorMessage(null);
    if (!onLoginSubmit) {
      const lower = loginPhone.toLowerCase();
      if (lower.includes('admin') || lower.includes('901')) onLoginSuccess('admin');
      else if (lower.includes('donatur') || lower.includes('101')) onLoginSuccess('donatur');
      else onLoginSuccess('penerima');
      return;
    }

    setSubmitting(true);
    try {
      const res = await onLoginSubmit(loginPhone, loginPass);
      if (res.stepUpRequired && res.stepUpChallengeId) {
        setStepUpModal({ challengeId: res.stepUpChallengeId });
        return;
      }
      onLoginSuccess(res.role);
    } catch (err) {
      setLoginError(true);
      setErrorMessage(
        err instanceof ApiError ? err.message : 'Gagal terhubung ke server backend.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void executeLogin(identifier, password);
  };

  const handleVerifyStepUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stepUpModal || !onStepUpSubmit) return;
    setStepUpErr(null);
    setSubmitting(true);
    try {
      await onStepUpSubmit(stepUpModal.challengeId, stepUpCode.trim());
      setStepUpModal(null);
      onLoginSuccess('admin');
    } catch (err) {
      setStepUpErr(err instanceof ApiError ? err.message : 'Kode step-up tidak valid.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 bg-white flex flex-col justify-between p-5 relative">
      <div className="space-y-4 pt-2">
        <div className="flex flex-col items-center text-center">
          <AsakitaShieldLogo size={58} />
          <h2 className="text-xl font-extrabold text-[#16221B] mt-3">Selamat Datang Kembali</h2>
          <p className="text-[11.5px] text-[#5E7166] mt-0.5">
            Login No. WhatsApp • Sistem otomatis mengenali peran (RBAC)
          </p>
        </div>

        {loginError && (
          <ErrorAlert
            title="Login gagal"
            message={errorMessage ?? 'Periksa kata sandi atau nomor WhatsApp Anda.'}
          />
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-[11px] font-bold text-[#2B3D32] mb-1">
              No. WhatsApp
            </label>
            <input
              type="text"
              value={identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                setLoginError(false);
                setErrorMessage(null);
              }}
              placeholder="Nomor WhatsApp Anda"
              className="w-full px-3 py-2.5 rounded-xl border border-[#DCE3DF] text-xs font-semibold focus:outline-none focus:border-[#147A42]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#2B3D32] mb-1">Kata Sandi</label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setLoginError(false);
                  setErrorMessage(null);
                }}
                placeholder="Kata sandi Anda"
                className={`w-full px-3 py-2.5 pr-9 rounded-xl border text-xs font-semibold focus:outline-none ${
                  loginError
                    ? 'border-[#EF4444] bg-[#FEF2F2]'
                    : 'border-[#DCE3DF] focus:border-[#147A42]'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7E73] cursor-pointer"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <div className="flex items-center justify-between mt-1.5">
              <button
                type="button"
                onClick={() => setPendingModal(true)}
                className="text-[10.5px] font-semibold text-[#5E7166] hover:text-[#147A42] cursor-pointer"
              >
                Lihat status verifikasi akun
              </button>
              <button
                type="button"
                onClick={() => onNavigate('forgot-password')}
                className="text-[11px] font-bold text-[#147A42] cursor-pointer"
              >
                Lupa kata sandi?
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-xl bg-[#147A42] disabled:opacity-60 text-white font-bold text-sm shadow-sm cursor-pointer"
          >
            {submitting ? 'Memproses...' : loginError ? 'Perbaiki & Masuk' : 'Masuk Sekarang'}
          </button>
          <div className="text-center">
            <ContactAdminLink />
          </div>
        </form>

        {/* UX-03: panel login cepat akun Seed hanya muncul saat development */}
        {import.meta.env.DEV && (
          <div className="rounded-xl bg-[#F5F8F6] border border-[#E4EBE7] p-3 space-y-2">
            <div className="flex items-center justify-center gap-1.5 text-[10.5px] font-bold text-[#486053]">
              <Sparkles className="w-3.5 h-3.5 text-[#147A42]" />
              <span>Login cepat akun Seed (isi dulu sandi di atas)</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setIdentifier('+6281100000201');
                  void executeLogin('+6281100000201', password);
                }}
                className="py-2 rounded-lg bg-white border border-[#CFE3D6] text-[11px] font-bold text-[#147A42] hover:bg-[#EAF6EF] cursor-pointer"
              >
                Penerima
              </button>
              <button
                type="button"
                onClick={() => {
                  setIdentifier('+6281100000101');
                  void executeLogin('+6281100000101', password);
                }}
                className="py-2 rounded-lg bg-white border border-[#CFE3D6] text-[11px] font-bold text-[#147A42] hover:bg-[#EAF6EF] cursor-pointer"
              >
                Donatur
              </button>
              <button
                type="button"
                onClick={() => {
                  setIdentifier('+6281100000901');
                  void executeLogin('+6281100000901', password);
                }}
                className="py-2 rounded-lg bg-[#16221B] text-[11px] font-bold text-white hover:bg-[#147A42] cursor-pointer"
              >
                Admin
              </button>
            </div>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => onNavigate('register')}
        className="w-full py-3 rounded-xl border border-[#DCE3DF] text-[#16221B] font-bold text-xs hover:bg-[#F7F9F8] cursor-pointer"
      >
        Daftar Akun Baru
      </button>

      <ModalSheet
        open={Boolean(stepUpModal)}
        onClose={() => setStepUpModal(null)}
        title="Verifikasi Step-Up Admin (OTP)"
      >
        <form onSubmit={handleVerifyStepUp} className="space-y-3">
          <p className="text-xs text-[#55695E]">
            Admin wajib verifikasi OTP step-up.
            {SHOW_OTP_INBOX && ' Mode uji coba: kode OTP muncul di kotak "WA simulasi" di pojok bawah.'}
          </p>
          {stepUpErr && <ErrorAlert title="OTP Step-Up Gagal" message={stepUpErr} />}
          <input
            type="text"
            value={stepUpCode}
            onChange={(e) => setStepUpCode(e.target.value)}
            placeholder="Masukkan 4 digit OTP"
            maxLength={8}
            className="w-full px-3 py-2.5 rounded-xl border border-[#DCE3DF] text-center text-base font-extrabold tracking-[0.4em]"
          />
          <button
            type="submit"
            disabled={submitting || stepUpCode.trim().length < 4}
            className="w-full py-3 rounded-xl bg-[#147A42] disabled:opacity-50 text-white font-bold text-sm cursor-pointer"
          >
            {submitting ? 'Memverifikasi...' : 'Verifikasi & Masuk Dashboard'}
          </button>
        </form>
      </ModalSheet>

      <ModalSheet
        open={pendingModal}
        onClose={() => {
          setPendingModal(false);
          onClosePendingModal?.();
        }}
        title="Akun Masih Diverifikasi Admin"
      >
        <div className="flex flex-col items-center text-center space-y-3">
          <HeartLock3D size={86} />
          <div className="w-full rounded-xl bg-[#F7F9F8] border border-[#E4EBE7] p-3 text-left">
            <p className="text-xs font-extrabold text-[#147A42]">Menunggu Verifikasi Admin</p>
            <p className="text-[11px] text-[#55695E] mt-1 leading-relaxed">
              Mohon tunggu maksimal 24 jam. Kami mengirimkan kabar melalui WhatsApp.
            </p>
          </div>
          <div className="w-full rounded-xl bg-[#EEF8F2] p-3 text-left">
            <p className="text-[11px] font-bold text-[#155233]">Data tetap terlindungi</p>
            <p className="text-[11px] text-[#355A45] mt-0.5">
              Berkas dienkripsi. Setiap akses dicatat dalam audit log.
            </p>
          </div>
          <div className="w-full space-y-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setPendingModal(false);
                onClosePendingModal?.();
              }}
              className="w-full py-3 rounded-xl bg-[#147A42] text-white font-bold text-sm cursor-pointer"
            >
              Oke, Mengerti
            </button>
            <button
              type="button"
              onClick={() => {
                setPendingModal(false);
                onClosePendingModal?.();
                onNavigate('public-dashboard');
              }}
              className="w-full py-3 rounded-xl border border-[#CFE3D6] text-[#147A42] font-bold text-sm cursor-pointer"
            >
              Lihat Dasbor Publik
            </button>
          </div>
        </div>
      </ModalSheet>
    </div>
  );
};

export const ForgotPasswordScreen: React.FC<{
  phone: string;
  onBack: () => void;
  onSuccess: () => void;
}> = ({ phone, onBack, onSuccess }) => {
  const [wa, setWa] = useState(phone);
  const [otpChallengeId, setOtpChallengeId] = useState<string | null>(null);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  // UX-12: kata sandi baru dikosongkan
  const [newPass, setNewPass] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const passOk = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/.test(newPass);

  const handleRequestOtp = async () => {
    setErr(null);
    try {
      const res = await asakitaApi.passwordResetRequest(wa);
      setOtpChallengeId(res.otpChallengeId);
      setOtpSent(true);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Gagal meminta OTP reset sandi.');
    }
  };

  const handleConfirmReset = async () => {
    setErr(null);
    if (!otpChallengeId) {
      setErr('Kirim kode OTP terlebih dahulu.');
      return;
    }
    setSubmitting(true);
    try {
      await asakitaApi.passwordResetConfirm(otpChallengeId, otp.trim(), newPass);
      onSuccess();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Gagal memperbarui kata sandi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 bg-white flex flex-col">
      <TopHeader title="Pulihkan Sandi" onBack={onBack} />
      <div className="p-5 space-y-3.5 flex-1">
        <div>
          <h2 className="text-[19px] font-extrabold text-[#16221B]">Kembali ke akun Anda.</h2>
          <p className="text-xs text-[#5B6E63] mt-1">
            Verifikasi nomor WhatsApp sebelum membuat sandi baru.
          </p>
        </div>

        {err && <ErrorAlert title="Gagal memulihkan sandi" message={err} />}

        <div>
          <label className="block text-[11px] font-bold text-[#2B3D32] mb-1">No. WhatsApp</label>
          <input
            type="tel"
            value={wa}
            onChange={(e) => setWa(e.target.value)}
            placeholder="Nomor WhatsApp Anda"
            className="w-full px-3 py-2.5 rounded-xl border border-[#DCE3DF] text-xs font-semibold focus:outline-none focus:border-[#147A42]"
          />
          <button
            type="button"
            onClick={handleRequestOtp}
            className="w-full mt-2 py-2.5 rounded-xl bg-[#EEF8F2] border border-[#CFE3D6] text-[#147A42] text-xs font-bold cursor-pointer"
          >
            {otpSent
              ? SHOW_OTP_INBOX
                ? 'Kode OTP Terkirim ✓ (lihat kotak WA simulasi)'
                : 'Kode OTP Terkirim ✓'
              : 'Kirim Kode OTP'}
          </button>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-[#2B3D32] mb-1">Kode OTP</label>
          <input
            type="text"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            placeholder="4 digit"
            className="w-full px-3 py-2.5 rounded-xl border border-[#DCE3DF] text-xs font-bold tracking-[0.4em] focus:outline-none focus:border-[#147A42]"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold text-[#2B3D32] mb-1">Kata Sandi Baru</label>
          <div className="relative">
            <input
              type={showPass ? 'text' : 'password'}
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="Minimal 8 karakter (huruf & angka)"
              className="w-full px-3 py-2.5 pr-9 rounded-xl border border-[#DCE3DF] text-xs font-semibold focus:outline-none focus:border-[#147A42]"
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7E73] cursor-pointer"
            >
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <p
            className={`text-[10.5px] mt-1 font-semibold ${
              passOk ? 'text-[#147A42]' : 'text-[#6B7E73]'
            }`}
          >
            {passOk ? '✓ Syarat sandi terpenuhi' : 'Minimal 8 karakter, memuat huruf dan angka'}
          </p>
        </div>

        <div className="rounded-xl bg-[#F4F8F5] border border-[#E1E8E4] p-3">
          <p className="text-xs font-bold text-[#16221B]">Minimal 8 karakter</p>
          <p className="text-[11px] text-[#5B6E63] mt-0.5">
            Gunakan gabungan huruf dan angka. Jangan bagikan kode OTP.
          </p>
        </div>

        <button
          type="button"
          disabled={submitting || !otpSent || otp.trim().length < 4 || !passOk}
          onClick={handleConfirmReset}
          className="w-full py-3.5 rounded-xl bg-[#147A42] disabled:opacity-60 text-white font-bold text-sm shadow-sm cursor-pointer"
        >
          {submitting ? 'Menyimpan...' : 'Simpan Kata Sandi'}
        </button>
      </div>
    </div>
  );
};

export const ForgotDoneScreen: React.FC<{ onGoLogin: () => void }> = ({ onGoLogin }) => (
  <div className="flex-1 bg-white flex flex-col justify-between px-6 py-10">
    <div className="flex flex-col items-center text-center my-auto space-y-3">
      <CheckBadge3D size={116} />
      <h2 className="text-xl font-extrabold text-[#16221B] pt-2">Sandi Diperbarui!</h2>
      <p className="text-xs text-[#5B6E63]">
        Kata sandi berhasil diubah! Silakan masuk dengan sandi baru.
      </p>
    </div>
    <button
      type="button"
      onClick={onGoLogin}
      className="w-full py-3.5 rounded-xl bg-[#147A42] text-white font-bold text-sm shadow-sm cursor-pointer"
    >
      Masuk ke Akun
    </button>
  </div>
);
