import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Lock,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  WifiOff,
  BarChart3,
} from 'lucide-react';
import {
  AsakitaShieldLogo,
  GiftBox3D,
  GroceryBag3D,
  HeartLock3D,
  OfflineCloud3D,
} from '../components/Illustrations';
import { TopHeader } from '../components/ui/Primitives';
import { asakitaApi, PublicMetricsDto } from '../api/asakitaApi';
import { PUBLIC_STATS } from '../data/mockData';
import { ScreenId } from '../types/asakita';

interface OnboardingProps {
  onNavigate: (screen: ScreenId) => void;
}

export const SplashScreen: React.FC<OnboardingProps> = ({ onNavigate }) => (
  <div className="flex-1 asakita-gradient text-white flex flex-col justify-between px-6 py-8">
    <div className="h-4" />

    <div className="flex flex-col items-center text-center my-auto">
      <div className="p-2.5 rounded-[26px] bg-white/15 backdrop-blur-sm border border-white/20 mb-5 shadow-xl">
        <AsakitaShieldLogo size={82} inverted />
      </div>
      <h1 className="text-[28px] font-extrabold tracking-[0.14em]">ASAKITA</h1>
      <p className="text-[11px] text-white/85 font-medium mt-1.5">
        Amanah • Terpercaya • Tepat Sasaran
      </p>

      <div className="flex items-center justify-center gap-1.5 mt-5">
        {['Sisi penerima', 'Sisi donatur', 'Mitra'].map((pill) => (
          <span
            key={pill}
            className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-black/15 border border-white/20"
          >
            {pill}
          </span>
        ))}
      </div>
    </div>

    <div className="space-y-3 pb-1">
      <button
        type="button"
        onClick={() => onNavigate('onboarding-1')}
        className="w-full py-3.5 rounded-xl bg-white text-[#116E3B] font-bold text-sm shadow-lg active:scale-[0.98] transition cursor-pointer"
      >
        Mulai perjalanan
      </button>
      <p className="text-center text-[10px] text-white/75 font-medium">
        PAA Negeri 11 • 3 Detik
      </p>
    </div>
  </div>
);

export const OnboardingScreen: React.FC<{
  step: 1 | 2 | 3;
  onNavigate: (screen: ScreenId) => void;
}> = ({ step, onNavigate }) => {
  const slides = {
    1: {
      illustration: <HeartLock3D size={160} />,
      title: 'Privasi & Martabat Terjaga (Sitr)',
      desc: 'Identitas penerima disamarkan menjadi inisial. Kontak hanya dibuka terbatas setelah Donatur menyetujui.',
      next: 'onboarding-2' as ScreenId,
      cta: 'Lanjut',
    },
    2: {
      illustration: <GiftBox3D size={160} />,
      title: 'Kurasi Adil & Tepat Sasaran',
      desc: 'Bantuan diprioritaskan berdasar urgensi, kerentanan, lokasi & pemerataan, bukan siapa viral.',
      next: 'onboarding-3' as ScreenId,
      cta: 'Lanjut',
    },
    3: {
      illustration: <GroceryBag3D size={160} />,
      title: 'Berbagi Barang & Pangan Layak',
      desc: 'Pantau pengajuan hingga bukti serah terima dua sisi. Pilih Mode Ikhlas Anonim saat berbagi.',
      next: 'welcome' as ScreenId,
      cta: 'Mulai Sekarang',
    },
  };

  const current = slides[step];

  return (
    <div className="flex-1 bg-white flex flex-col justify-between px-6 py-4">
      <div className="flex items-center justify-start">
        <button
          type="button"
          onClick={() => onNavigate('welcome')}
          className="text-xs font-semibold text-[#5E7066] hover:text-[#147A42] flex items-center gap-1 cursor-pointer"
        >
          Lewati <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex flex-col justify-center my-auto space-y-6">
        <div className="flex items-center justify-center py-4">{current.illustration}</div>

        <div className="text-left space-y-2.5">
          <h2 className="text-[22px] font-extrabold text-[#16221B] leading-tight">
            {current.title}
          </h2>
          <p className="text-[12.5px] text-[#5B6D63] leading-relaxed">{current.desc}</p>

          <div className="flex items-center gap-1.5 pt-2">
            {[1, 2, 3].map((dot) => (
              <span
                key={dot}
                className={`h-1.5 rounded-full transition-all ${
                  dot === step ? 'w-5 bg-[#147A42]' : 'w-1.5 bg-[#D2DDD6]'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-2.5 pb-1">
        <button
          type="button"
          onClick={() => onNavigate(current.next)}
          className="w-full py-3.5 rounded-xl bg-[#147A42] hover:bg-[#116837] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.99] transition cursor-pointer"
        >
          <span>{current.cta}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
        <p className="text-center text-[10.5px] text-[#83948A] font-medium">
          Barang &amp; pangan. Bukan uang atau zakat.
        </p>
      </div>
    </div>
  );
};

export const WelcomeScreen: React.FC<OnboardingProps> = ({ onNavigate }) => (
  <div className="flex-1 bg-white flex flex-col justify-between p-4">
    <div className="space-y-4">
      <div className="asakita-gradient rounded-2xl p-4 text-white relative overflow-hidden shadow-md">
        <div className="flex items-center gap-1.5 mb-2">
          <AsakitaShieldLogo size={26} inverted />
          <span className="text-[10px] font-extrabold tracking-widest uppercase opacity-90">
            ASAKITA
          </span>
        </div>
        <h2 className="text-[19px] font-extrabold leading-snug max-w-[215px]">
          Berbagi Amanah, Tepat Sasaran
        </h2>
        <div className="inline-flex items-center mt-2.5 px-2.5 py-1 rounded-full bg-white/15 border border-white/20 text-[10px] font-semibold">
          1.248 Tersalur • 94% Tepat • Non-Custodial
        </div>
        <div className="absolute right-1 -bottom-2 opacity-95 pointer-events-none">
          <GiftBox3D size={86} />
        </div>
      </div>

      <div className="space-y-2.5 pt-1">
        <div className="flex items-start gap-3 p-3 rounded-2xl bg-[#F8FAF9] border border-[#EAEFEA]">
          <div className="w-8 h-8 rounded-xl bg-[#E8F5EE] text-[#147A42] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4.5 h-4.5" />
          </div>
          <div>
            <p className="text-xs font-bold text-[#16221B]">Kurasi dua sisi</p>
            <p className="text-[11px] text-[#5E7066] mt-0.5">
              Admin &amp; mitra memeriksa kelayakan.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 p-3 rounded-2xl bg-[#F8FAF9] border border-[#EAEFEA]">
          <div className="w-8 h-8 rounded-xl bg-[#E8F5EE] text-[#147A42] flex items-center justify-center shrink-0">
            <Lock className="w-4.5 h-4.5" />
          </div>
          <div>
            <p className="text-xs font-bold text-[#16221B]">Privasi Sitr terlindungi</p>
            <p className="text-[11px] text-[#5E7066] mt-0.5">
              Identitas dibuka sesuai persetujuan.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 p-3 rounded-2xl bg-[#F8FAF9] border border-[#EAEFEA]">
          <div className="w-8 h-8 rounded-xl bg-[#E8F5EE] text-[#147A42] flex items-center justify-center shrink-0">
            <PackageCheck className="w-4.5 h-4.5" />
          </div>
          <div>
            <p className="text-xs font-bold text-[#16221B]">Fokus barang &amp; makanan layak</p>
            <p className="text-[11px] text-[#5E7066] mt-0.5">
              Tanpa uang, payment gateway, atau zakat.
            </p>
          </div>
        </div>
      </div>
    </div>

    <div className="space-y-2 pt-3">
      <button
        type="button"
        onClick={() => onNavigate('login')}
        className="w-full py-3 rounded-xl bg-[#147A42] hover:bg-[#116837] text-white font-bold text-sm shadow-sm transition cursor-pointer"
      >
        Masuk ke Akun
      </button>
      <button
        type="button"
        onClick={() => onNavigate('register')}
        className="w-full py-3 rounded-xl bg-white border border-[#147A42] text-[#147A42] font-bold text-sm hover:bg-[#F3FAF5] transition cursor-pointer"
      >
        Daftar Akun Baru
      </button>
      <button
        type="button"
        onClick={() => onNavigate('public-dashboard')}
        className="w-full py-2.5 rounded-xl bg-[#F1F5F3] text-[#1E4731] font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-[#E5ECE8] transition cursor-pointer"
      >
        <BarChart3 className="w-3.5 h-3.5" />
        <span>Dasbor Transparansi Publik</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </div>
  </div>
);

export const PublicDashboardScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [metrics, setMetrics] = useState<PublicMetricsDto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    asakitaApi
      .publicMetrics()
      .then((res) => {
        if (active) setMetrics(res);
      })
      .catch(() => {
        // fallback to default display
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const totalDistributed = metrics ? String(metrics.completedShipments) : PUBLIC_STATS.totalDistributed;
  const onTargetRate =
    metrics && metrics.month.onTargetRatio !== '<5'
      ? `${Math.round(Number(metrics.month.onTargetRatio) * 100)}%`
      : metrics
      ? '<5'
      : PUBLIC_STATS.onTargetRate;
  const districtsCount = metrics ? String(metrics.byDistrict.length || 0) : PUBLIC_STATS.districtsCount;
  const avgResponse =
    metrics && metrics.month.medianHoursToMatch !== '<5'
      ? `${metrics.month.medianHoursToMatch} Jam`
      : metrics
      ? '<5'
      : PUBLIC_STATS.avgResponse;

  const foodCount =
    metrics?.byCategory
      .filter((c) => c.category.toLowerCase().includes('makan') || c.category.toLowerCase().includes('minum'))
      .reduce((acc, c) => acc + (typeof c.completed === 'number' ? c.completed : 0), 0) ?? 0;
  const totalCatCount =
    metrics?.byCategory.reduce(
      (acc, c) => acc + (typeof c.completed === 'number' ? c.completed : 0),
      0
    ) ?? 0;

  const foodPct = totalCatCount > 0 ? Math.round((foodCount / totalCatCount) * 100) : PUBLIC_STATS.foodPct;
  const goodsPct = totalCatCount > 0 ? 100 - foodPct : PUBLIC_STATS.goodsPct;

  const regionRows =
    metrics && metrics.byDistrict.length > 0
      ? metrics.byDistrict.map((d) => ({
          name: d.districtName,
          label: typeof d.completed === 'number' ? `${d.completed} paket` : '<5 paket',
          pct:
            typeof d.completed === 'number' && typeof metrics.completedShipments === 'number' && metrics.completedShipments > 0
              ? Math.round((d.completed / metrics.completedShipments) * 100)
              : 20,
        }))
      : PUBLIC_STATS.regions.map((r) => ({ name: r.name, label: `${r.pct}%`, pct: r.pct }));

  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const panganStroke = (foodPct / 100) * circumference;

  return (
    <div className="flex-1 bg-[#F7F9F8] flex flex-col">
      <TopHeader
        title="Transparansi Publik"
        rightText={loading ? 'Memuat...' : metrics ? 'Live API' : 'Offline'}
        onBack={onBack}
      />
      <div className="p-4 space-y-3.5 overflow-y-auto">
        <div className="asakita-gradient rounded-2xl p-4 text-white shadow-sm">
          <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-black/15 text-[10px] font-bold mb-1.5">
            <Sparkles className="w-3 h-3" />
            <span>0% Identitas Penerima</span>
          </div>
          <h2 className="text-lg font-extrabold leading-snug">Dampak yang bisa dipercaya.</h2>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {[
            {
              value: totalDistributed,
              label: 'Paket Tersalur',
              bg: 'bg-[#EDF8F1] border-[#D5ECDD]',
              tone: 'text-[#147A42]',
            },
            {
              value: onTargetRate,
              label: 'Tepat Sasaran',
              bg: 'bg-[#FFF3EE] border-[#FADCD2]',
              tone: 'text-[#C2410C]',
            },
            {
              value: districtsCount,
              label: 'Kecamatan',
              bg: 'bg-[#EFF6FF] border-[#D7E6FD]',
              tone: 'text-[#1D4ED8]',
            },
            {
              value: avgResponse,
              label: 'Median Matching',
              bg: 'bg-[#FFFBEB] border-[#FDE68A]',
              tone: 'text-[#B45309]',
            },
          ].map((stat) => (
            <div key={stat.label} className={`rounded-2xl p-3.5 border ${stat.bg}`}>
              <p className={`text-xl font-extrabold ${stat.tone}`}>{stat.value}</p>
              <p className="text-[11px] font-semibold text-[#4B5D53] mt-0.5">{stat.label}</p>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#E5EBE7] flex items-center gap-4">
          <svg width="86" height="86" viewBox="0 0 86 86" className="shrink-0">
            <circle cx="43" cy="43" r={radius} fill="none" stroke="#F59E0B" strokeWidth="11" />
            <circle
              cx="43"
              cy="43"
              r={radius}
              fill="none"
              stroke="#147A42"
              strokeWidth="11"
              strokeDasharray={`${panganStroke} ${circumference}`}
              strokeLinecap="round"
              transform="rotate(-90 43 43)"
            />
          </svg>
          <div className="space-y-1">
            <p className="text-xs font-extrabold text-[#16221B]">
              {foodPct}% Pangan • {goodsPct}% Barang
            </p>
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#3B4F43]">
              <span className="w-2 h-2 rounded-full bg-[#147A42]" />
              <span>Pangan Layak</span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#3B4F43]">
              <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
              <span>Barang Kebutuhan</span>
            </div>
            <p className="text-[10.5px] text-[#7A8C82]">
              {metrics ? `Periode ${metrics.month.month} • Min sel ${metrics.minCell}` : PUBLIC_STATS.periodLabel}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#E5EBE7] space-y-2.5">
          <p className="text-xs font-extrabold text-[#16221B]">Sebaran wilayah</p>
          {regionRows.map((reg) => (
            <div key={reg.name} className="space-y-1">
              <div className="flex justify-between text-[11px] font-semibold text-[#304539]">
                <span>{reg.name}</span>
                <span>{reg.label}</span>
              </div>
              <div className="h-2 rounded-full bg-[#EAEFEA] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#147A42]"
                  style={{ width: `${Math.max(8, reg.pct)}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-2xl bg-[#EEF6F1] border border-[#D4E8DC] p-3 text-center">
          <p className="text-xs font-extrabold text-[#147A42]">Non-Custodial</p>
          <p className="text-[11px] text-[#3B5B49] mt-0.5">
            Tanpa menampung uang. Tanpa pembayaran atau zakat.
          </p>
        </div>
      </div>
    </div>
  );
};

export const OfflineScreen: React.FC<{ onRetry: () => void }> = ({ onRetry }) => (
  <div className="flex-1 bg-white flex flex-col justify-between px-6 py-8">
    <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#B45309] bg-[#FEF3C7] px-3 py-1 rounded-full self-center">
      <WifiOff className="w-3.5 h-3.5" />
      <span>Luring</span>
    </div>

    <div className="flex flex-col items-center text-center my-auto px-2">
      <OfflineCloud3D size={126} />
      <h2 className="text-xl font-extrabold text-[#16221B] mt-4">Sinyal Terputus</h2>
      <p className="text-xs text-[#5B6D63] leading-relaxed mt-2">
        Draf tersimpan aman di perangkat. Sambungkan internet untuk melanjutkan. Unggah foto hanya
        saat koneksi kembali.
      </p>

      <div className="w-full rounded-xl bg-[#F0F8F3] border border-[#D4E8DC] p-3.5 mt-5 text-left">
        <p className="text-xs font-bold text-[#147A42]">PAA tetap menemani</p>
        <p className="text-[11px] text-[#3B5B49] mt-0.5">
          Data sensitif tidak dikirim ulang tanpa persetujuan.
        </p>
      </div>
    </div>

    <button
      type="button"
      onClick={onRetry}
      className="w-full py-3.5 rounded-xl bg-[#147A42] text-white font-bold text-sm shadow-sm cursor-pointer"
    >
      Muat Ulang
    </button>
  </div>
);
