import React, { useState } from 'react';
import { Layers, WifiOff, AlertTriangle, CheckCircle2, ChevronRight, X } from 'lucide-react';
import { ScreenId } from '../types/asakita';

export type SimFlag =
  | 'register-err'
  | 'otp-err'
  | 'kyc-blur'
  | 'login-err'
  | 'login-pending'
  | 'quota-full'
  | 'sitr-sensitive'
  | 'docs-err'
  | 'confirm-err'
  | 'track-diajukan'
  | 'donor-add'
  | 'donor-food-err'
  | 'donor-confirm'
  | 'donor-reject-err'
  | 'donor-reject-done'
  | 'donor-photo-modal'
  | null;

interface DemoToolkitProps {
  currentScreen: ScreenId;
  onJump: (screen: ScreenId, flag?: SimFlag) => void;
}

export const DemoToolkit: React.FC<DemoToolkitProps> = ({ currentScreen, onJump }) => {
  const [open, setOpen] = useState(false);

  // Tombol navigator hanya untuk development, hilang otomatis di build produksi
if (!import.meta.env.DEV) return null;

  const flowGroups: {
    label: string;
    items: { title: string; screen: ScreenId; flag?: SimFlag; badge?: string }[];
  }[] = [
    {
      label: 'FASE 0 • Mulai Dengan Aman',
      items: [
        { title: '1. Splash Screen Awal', screen: 'splash' },
        { title: '1A. Onboarding Sitr', screen: 'onboarding-1' },
        { title: '1B. Onboarding Skor Adil', screen: 'onboarding-2' },
        { title: '1C. Onboarding Pangan', screen: 'onboarding-3' },
        { title: '2. Welcome Hub', screen: 'welcome' },
        { title: '2A. Daftar Akun', screen: 'register' },
        { title: '2A-Err. Validasi Daftar', screen: 'register', flag: 'register-err', badge: 'Err' },
        { title: '2A-1. Verifikasi OTP', screen: 'otp' },
        { title: '2A-1-Err. OTP Salah', screen: 'otp', flag: 'otp-err', badge: 'Err' },
        { title: '2A-2. Scan Berkas KYC', screen: 'kyc' },
        { title: '2A-2-Err. Foto Buram', screen: 'kyc', flag: 'kyc-blur', badge: 'Modal' },
        { title: '2A-3. Berhasil Daftar', screen: 'register-success' },
        { title: '2B. Login Akun', screen: 'login' },
        { title: '2B-Err. Login Gagal', screen: 'login', flag: 'login-err', badge: 'Err' },
        { title: '2B-Pending. Kurator', screen: 'login', flag: 'login-pending', badge: 'Modal' },
        { title: '2B-1. Pulihkan Sandi', screen: 'forgot-password' },
        { title: '2B-1-Done. Sandi Diubah', screen: 'forgot-done' },
        { title: '0E-Offline. Sinyal Putus', screen: 'offline', badge: 'Edge' },
        { title: '0P. Transparansi Publik', screen: 'public-dashboard' },
      ],
    },
    {
      label: 'FASE 1 • Penerima (3P)',
      items: [
        { title: '3P. Beranda Penerima', screen: 'home' },
        { title: '3P-Kuota / 3P-1. Kuota Penuh', screen: 'home', flag: 'quota-full', badge: 'Modal' },
        { title: '3P-2. Katalog Kebutuhan', screen: 'catalog' },
        { title: '3P-3. Detail Kebutuhan', screen: 'request-detail' },
        { title: '3P-3-Err. Filter Adab Sitr', screen: 'request-detail', flag: 'sitr-sensitive', badge: 'Modal' },
        { title: '3P-4. Berkas & Lokasi', screen: 'request-docs' },
        { title: '3P-4-Err. Gagal Unggah', screen: 'request-docs', flag: 'docs-err', badge: 'Err' },
        { title: '3P-5. Pratinjau Sitr', screen: 'request-preview' },
        { title: '3P-5-Done. Diajukan', screen: 'request-submitted' },
        { title: '3P-6. Riwayat Pengajuan', screen: 'history' },
        { title: '3P-7. Lacak Dikirim', screen: 'track' },
        { title: '3P-7A. Lacak Diajukan', screen: 'track', flag: 'track-diajukan' },
        { title: '3P-7B. Perlu Perbaikan', screen: 'needs-revision' },
        { title: '3P-8. Konfirmasi Terima', screen: 'confirm-receipt' },
        { title: '3P-8-Err. Bukti Kosong', screen: 'confirm-receipt', flag: 'confirm-err', badge: 'Err' },
        { title: '3P-8-Done. Selesai', screen: 'confirm-done' },
        { title: '3P-9. Kanal Banding', screen: 'appeal' },
        { title: '3P-10. Profil Bento & PDP', screen: 'profile' },
        { title: '3P-10-Edit. Edit Data', screen: 'edit-profile' },
        { title: '3P-10-Delete-Done. Hapus', screen: 'delete-done' },
      ],
    },
    {
      label: 'FASE 2 • Donatur (4D)',
      items: [
        { title: '4D. Beranda Donatur', screen: 'donor-home', badge: 'Role' },
        { title: '4D-Modal-Add. Pilih Hibah', screen: 'donor-home', flag: 'donor-add', badge: 'Modal' },
        { title: '4D-1. Form Hibah Barang', screen: 'donor-form-goods' },
        { title: '4D-2. Form Hibah Makanan', screen: 'donor-form-food' },
        { title: '4D-2-Err. Keamanan Pangan', screen: 'donor-form-food', flag: 'donor-food-err', badge: 'Modal' },
        { title: '4D-3. Metode Penyaluran', screen: 'donor-method' },
        { title: '4D-3-Done. Terdaftar', screen: 'donor-submitted' },
        { title: '4D-4. Daftar Matching', screen: 'donor-matching' },
        { title: '4D-5. Tinjau Profil Sitr', screen: 'donor-review' },
        { title: '4D-5-Confirm. Konfirmasi', screen: 'donor-review', flag: 'donor-confirm', badge: 'Modal' },
        { title: '4D-6. Alasan Penolakan', screen: 'donor-reject' },
        { title: '4D-6-Err. Alasan Kosong', screen: 'donor-reject', flag: 'donor-reject-err', badge: 'Err' },
        { title: '4D-6-Done. Diteruskan', screen: 'donor-reject', flag: 'donor-reject-done', badge: 'Modal' },
        { title: '4D-7. Kontak & Bukti Kirim', screen: 'donor-contact' },
        { title: '4D-7-Modal-Foto. Pilih Foto', screen: 'donor-contact', flag: 'donor-photo-modal', badge: 'Modal' },
        { title: '4D-7-Foto. Pratinjau Bukti', screen: 'donor-photo-preview' },
        { title: '4D-7-Done. Dikirim!', screen: 'donor-sent' },
        { title: '4D-8. Selesai 2 Sisi & Doa', screen: 'donor-done' },
        { title: '4D-9. Profil Bento Donatur', screen: 'donor-profile' },
        { title: '4D-9-PDP. Privasi Donatur', screen: 'donor-pdp' },
      ],
    },
    {
      label: 'FASE 3 • Admin Kurator (Desktop)',
      items: [
        { title: 'Admin Kurator Dashboard (/admin)', screen: 'admin', badge: 'Desktop' },
      ],
    },
  ];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-4 right-4 z-50 px-3.5 py-2.5 rounded-full bg-[#16221B] text-white text-xs font-bold shadow-xl flex items-center gap-2 hover:bg-[#147A42] transition cursor-pointer"
      >
        <Layers className="w-4 h-4 text-[#4ADE80]" />
        <span className="hidden sm:inline">Navigator Layar ({currentScreen})</span>
        <span className="sm:hidden">Layar</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex justify-end"
          onClick={() => setOpen(false)}
        >
          <aside
            className="w-full max-w-[340px] bg-white h-full shadow-2xl flex flex-col animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-[#E5EBE7] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-[#16221B]">Navigator Alur ASAKITA</h3>
                <p className="text-[11px] text-[#5B6E63]">
                  Seluruh layar Fase 0, Penerima (3P) &amp; Donatur (4D)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F2F5F3] flex items-center justify-center text-[#3D4F45] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              {flowGroups.map((group) => (
                <div key={group.label} className="space-y-1.5">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#147A42]">
                    {group.label}
                  </p>
                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const active = currentScreen === item.screen && !item.flag;
                      return (
                        <button
                          key={item.title}
                          type="button"
                          onClick={() => {
                            onJump(item.screen, item.flag ?? null);
                            setOpen(false);
                          }}
                          className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition cursor-pointer ${
                            active
                              ? 'bg-[#EAF6EF] text-[#147A42] font-bold'
                              : 'hover:bg-[#F4F7F5] text-[#283B30]'
                          }`}
                        >
                          <span className="flex items-center gap-2 text-left">
                            {item.screen === 'offline' ? (
                              <WifiOff className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                            ) : item.badge === 'Err' ? (
                              <AlertTriangle className="w-3.5 h-3.5 text-[#DC2626] shrink-0" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#147A42]/70 shrink-0" />
                            )}
                            <span>{item.title}</span>
                          </span>
                          <span className="flex items-center gap-1 shrink-0">
                            {item.badge && (
                              <span
                                className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                                  item.badge === 'Err'
                                    ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                    : item.badge === 'Modal'
                                    ? 'bg-[#FEF3C7] text-[#B45309]'
                                    : 'bg-[#E0F2FE] text-[#0369A1]'
                                }`}
                              >
                                {item.badge}
                              </span>
                            )}
                            <ChevronRight className="w-3.5 h-3.5 text-[#8CA094]" />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
