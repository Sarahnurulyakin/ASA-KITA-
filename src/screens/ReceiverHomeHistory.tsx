import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Check,
  ChevronDown,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { AidThumbnail, GroceryBag3D, LocationPin3D, WarningTriangle3D } from '../components/Illustrations';
import { BottomNav, ModalSheet, TopHeader } from '../components/ui/Primitives';
import { MyAppealsCard } from '../components/MyAppeals';
import { RoleGuideButton, RoleGuideSheet, useRoleGuide } from '../components/RoleGuide';
import { NotificationDto } from '../api/asakitaApi';
import { AID_CATALOG } from '../data/mockData';
import { AidCategory, AidItem, AidRequest, ScreenId, UserProfile } from '../types/asakita';

interface HomeProps {
  user: UserProfile;
  requests: AidRequest[];
  notifications?: NotificationDto[];
  unreadCount?: number;
  onMarkNotifRead?: (id: string) => void;
  monthlyQuotaUsed: number;
  forceQuotaModal?: boolean;
  onCloseQuotaModal?: () => void;
  onNavigate: (s: ScreenId) => void;
  onSelectCategoryQuick: (cat: AidCategory) => void;
  onOpenRequest: (req: AidRequest) => void;
  onQuickApply: () => void;
}

export const ReceiverHomeScreen: React.FC<HomeProps> = ({
  user,
  requests,
  notifications = [],
  unreadCount = 0,
  onMarkNotifRead,
  monthlyQuotaUsed,
  forceQuotaModal = false,
  onCloseQuotaModal,
  onNavigate,
  onSelectCategoryQuick,
  onOpenRequest,
  onQuickApply,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [quotaModal, setQuotaModal] = useState(forceQuotaModal);
  const [notifOpen, setNotifOpen] = useState(false);
  const guide = useRoleGuide('penerima');

  useEffect(() => {
    setQuotaModal(forceQuotaModal);
  }, [forceQuotaModal]);

  const activeRequest =
    requests.find((r) => r.status === 'dikirim' || r.status === 'diajukan' || r.status === 'dikurasi') ??
    requests[0];
  const avatarInitials = user.initials.replace(/\./g, '');

  const handleQuickPlus = () => {
    if (monthlyQuotaUsed >= 2) {
      setQuotaModal(true);
      return;
    }
    onQuickApply();
  };

  return (
    <div className="flex-1 bg-[#F7F9F8] flex flex-col relative">
      <div className="flex-1 overflow-y-auto no-scrollbar">
        {/* Green curved hero */}
        <div className="asakita-gradient text-white px-4 pt-2.5 pb-5 rounded-b-[26px] shadow-sm">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => onNavigate('edit-profile')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/15 text-[11px] font-bold cursor-pointer"
            >
              <MapPin className="w-3 h-3" />
              <span>{user.district.split(',')[0]}</span>
              <ChevronDown className="w-3 h-3" />
            </button>

            <div className="flex items-center gap-2 relative">
              <RoleGuideButton onClick={guide.show} />
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notifikasi"
                className="w-8 h-8 rounded-full bg-black/15 flex items-center justify-center relative cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {(unreadCount > 0 || notifications.length === 0) && (
                  <span className="w-2 h-2 rounded-full bg-[#FBBF24] absolute top-1.5 right-1.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="w-8 h-8 rounded-full bg-white text-[#147A42] text-[11px] font-extrabold flex items-center justify-center cursor-pointer"
              >
                {avatarInitials}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-10 w-64 rounded-2xl bg-white text-[#16221B] p-3 shadow-xl border border-[#E2EAE5] z-30 animate-pop-in space-y-2 max-h-60 overflow-y-auto">
                  <p className="text-xs font-extrabold text-[#147A42]">
                    Notifikasi Terbaru {unreadCount > 0 ? `(${unreadCount})` : ''}
                  </p>
                  {notifications.length > 0 ? (
                    notifications.slice(0, 5).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => onMarkNotifRead?.(n.id)}
                        className={`w-full text-left p-2 rounded-xl border text-[11px] cursor-pointer ${
                          n.readAt ? 'bg-[#F8FAF9] border-[#E5EBE7]' : 'bg-[#EAF6EF] border-[#CFE3D6]'
                        }`}
                      >
                        <p className="font-extrabold text-[#16221B]">{n.title}</p>
                        <p className="text-[#4C5F54] mt-0.5">{n.body}</p>
                      </button>
                    ))
                  ) : (
                    <p className="text-[11px] text-[#4C5F54]">
                      {activeRequest
                        ? `${activeRequest.id} • ${activeRequest.statusLabel}`
                        : 'Belum ada notifikasi baru.'}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between mt-3.5 gap-2">
            <h2 className="text-[18px] font-extrabold leading-snug max-w-[215px]">
              Butuh bantuan apa hari ini, {user.initials}?
            </h2>
            <div className="shrink-0 -mr-1">
              <GroceryBag3D size={68} />
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSelectCategoryQuick('Semua');
            }}
            className="mt-3 relative"
          >
            <Search className="w-4 h-4 text-[#697B70] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari jenis bantuan..."
              className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-white text-[#16221B] text-xs font-medium placeholder:text-[#78897E] focus:outline-none shadow-xs"
            />
          </form>
        </div>

        <div className="p-4 space-y-3.5">
          {/* Status organisasi dari BE: CP harus tahu kenapa belum bisa mengajukan. */}
          {user.organizationStatus && user.organizationStatus !== 'TERVERIFIKASI' && (
            <div
              className={`rounded-2xl p-3.5 border text-[11.5px] ${
                user.organizationStatus === 'DITOLAK' || user.organizationStatus === 'PERLU_REVISI'
                  ? 'bg-[#FEF2F2] border-[#FECACA] text-[#7F1D1D]'
                  : 'bg-[#FFFBEB] border-[#FDE68A] text-[#78350F]'
              }`}
            >
              <p className="font-extrabold text-xs">
                {user.organizationName ?? 'Organisasi'}:{' '}
                {{
                  DRAF: 'belum dikirim untuk verifikasi',
                  MENUNGGU_VERIFIKASI: 'sedang diverifikasi Admin',
                  PERLU_REVISI: 'perlu revisi',
                  DITOLAK: 'ditolak',
                  DITANGGUHKAN: 'ditangguhkan',
                }[user.organizationStatus] ?? user.organizationStatus}
              </p>
              <p className="mt-0.5">
                {user.organizationStatus === 'MENUNGGU_VERIFIKASI'
                  ? 'Anda baru bisa mengajukan kebutuhan setelah organisasi dan CP Utama terverifikasi. Biasanya 1×24 jam.'
                  : user.organizationStatus === 'DITOLAK'
                  ? 'Lihat alasan di notifikasi. Anda dapat mengajukan banding dari menu Riwayat.'
                  : 'Lihat notifikasi untuk detail yang perlu dilengkapi.'}
              </p>
            </div>
          )}
          {!user.organizationStatus && user.role === 'penerima' && user.id && (
            <div className="rounded-2xl p-3.5 border bg-[#FFFBEB] border-[#FDE68A] text-[11.5px] text-[#78350F]">
              <p className="font-extrabold text-xs">Akun Anda belum terhubung ke organisasi</p>
              <p className="mt-0.5">Lengkapi data organisasi (langkah KYC) agar bisa mengajukan kebutuhan.</p>
            </div>
          )}
          {/* Active submission + Quota card */}
          <div className="bg-white rounded-2xl p-3.5 border border-[#E5EBE7] asakita-card-shadow space-y-2.5">
            {activeRequest ? (
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-[#16221B]">{activeRequest.id}</span>
                    <span className="px-2 py-0.5 rounded-full bg-[#EAF6EF] text-[#147A42] text-[10px] font-extrabold">
                      {activeRequest.status === 'dikirim' ? 'Dikirim ✓' : activeRequest.statusLabel}
                    </span>
                  </div>
                  <p className="text-[11px] font-semibold text-[#5E7066] mt-0.5">
                    {activeRequest.itemName} • {activeRequest.pickupLabel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenRequest(activeRequest)}
                  className="text-xs font-bold text-[#147A42] flex items-center gap-1 cursor-pointer"
                >
                  Lacak <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-[#5E7066]">Belum ada pengajuan aktif.</p>
                <button
                  type="button"
                  onClick={handleQuickPlus}
                  className="text-xs font-bold text-[#147A42] flex items-center gap-1 cursor-pointer"
                >
                  Ajukan <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="pt-2 border-t border-[#EFF3F0] space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-[#4B5E53]">Kuota pengajuan aktif: {monthlyQuotaUsed}/2</span>
                <span className="text-[#147A42]">
                  {monthlyQuotaUsed >= 2 ? 'Kuota penuh' : `Sisa ${2 - monthlyQuotaUsed} slot`}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-[#EAEFEA] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    monthlyQuotaUsed >= 2 ? 'bg-[#EA580C]' : 'bg-[#147A42]'
                  }`}
                  style={{ width: `${Math.min(100, (monthlyQuotaUsed / 2) * 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* 2x2 Category Grid */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-[13px] font-extrabold text-[#16221B]">Kebutuhan untuk keluarga</h3>
              <button
                type="button"
                onClick={() => onSelectCategoryQuick('Semua')}
                className="text-[11px] font-bold text-[#147A42] cursor-pointer"
              >
                Lihat Semua
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onSelectCategoryQuick('Pangan')}
                className="bg-white rounded-2xl p-3 border border-[#E5EBE7] asakita-card-shadow flex items-center justify-between text-left hover:border-[#147A42] transition cursor-pointer"
              >
                <div>
                  <p className="text-xs font-extrabold text-[#16221B]">Sembako</p>
                  <p className="text-[10px] text-[#64786D] mt-0.5">Beras, minyak</p>
                </div>
                <AidThumbnail type="sembako" size={38} />
              </button>

              <button
                type="button"
                onClick={() => onSelectCategoryQuick('Pangan')}
                className="bg-white rounded-2xl p-3 border border-[#E5EBE7] asakita-card-shadow flex items-center justify-between text-left hover:border-[#147A42] transition cursor-pointer"
              >
                <div>
                  <p className="text-xs font-extrabold text-[#16221B]">Makanan Layak</p>
                  <p className="text-[10px] text-[#64786D] mt-0.5">Nasi kotak</p>
                </div>
                <AidThumbnail type="makanan" size={38} />
              </button>

              <button
                type="button"
                onClick={() => onSelectCategoryQuick('Lansia & Anak')}
                className="bg-white rounded-2xl p-3 border border-[#E5EBE7] asakita-card-shadow flex items-center justify-between text-left hover:border-[#147A42] transition cursor-pointer"
              >
                <div>
                  <p className="text-xs font-extrabold text-[#16221B]">Nutrisi Lansia</p>
                  <p className="text-[10px] text-[#64786D] mt-0.5">Susu &amp; gizi</p>
                </div>
                <AidThumbnail type="lansia" size={38} />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('appeal')}
                className="bg-white rounded-2xl p-3 border border-[#E5EBE7] asakita-card-shadow flex items-center justify-between text-left hover:border-[#147A42] transition cursor-pointer"
              >
                <div>
                  <p className="text-xs font-extrabold text-[#16221B]">Kanal Banding</p>
                  <p className="text-[10px] text-[#64786D] mt-0.5">Ajukan banding</p>
                </div>
                <LocationPin3D size={38} />
              </button>
            </div>
          </div>

          <div className="rounded-xl bg-[#EEF6F1] border border-[#D4E8DC] p-3 flex items-center gap-2">
            <ShieldCheck className="w-4.5 h-4.5 text-[#147A42] shrink-0" />
            <p className="text-[10.5px] text-[#28533B] leading-relaxed">
              Data Anda aman. Hanya inisial &amp; kecamatan yang tampil untuk menjaga martabat.
            </p>
          </div>
        </div>
      </div>

      <BottomNav active="home" onNavigate={onNavigate} onQuickApply={handleQuickPlus} />

      <ModalSheet
        open={quotaModal}
        onClose={() => {
          setQuotaModal(false);
          onCloseQuotaModal?.();
        }}
      >
        <div className="flex flex-col items-center text-center space-y-3">
          <WarningTriangle3D size={60} />
          <h3 className="text-base font-extrabold text-[#16221B]">
            Kuota Pengajuan Bulan Ini Penuh (2/2)
          </h3>
          <p className="text-xs text-[#55695E] leading-relaxed">
            Demi pemerataan bantuan (UU-07), maksimal 2 pengajuan aktif sekaligus. Prioritas
            berikan kesempatan untuk keluarga lain di zona aman.
          </p>
          <div className="w-full space-y-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setQuotaModal(false);
                onCloseQuotaModal?.();
                onNavigate('track');
              }}
              className="w-full py-3 rounded-xl bg-[#147A42] text-white font-bold text-sm cursor-pointer"
            >
              Pantau Bantuan Berjalan
            </button>
            <button
              type="button"
              onClick={() => {
                setQuotaModal(false);
                onCloseQuotaModal?.();
                onNavigate('appeal');
              }}
              className="w-full py-3 rounded-xl border border-[#F59E0B] text-[#B45309] font-bold text-sm cursor-pointer"
            >
              Darurat? Ajukan Banding
            </button>
          </div>
        </div>
      </ModalSheet>
      <RoleGuideSheet role="penerima" open={guide.open} onClose={guide.close} />
    </div>
  );
};

export const CatalogScreen: React.FC<{
  initialCategory: AidCategory;
  catalogItems?: AidItem[];
  selectedItem: AidItem;
  onSelectItem: (item: AidItem) => void;
  onBack: () => void;
  onNext: () => void;
}> = ({ initialCategory, catalogItems, selectedItem, onSelectItem, onBack, onNext }) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<AidCategory>(initialCategory);

  const categories: AidCategory[] = ['Semua', 'Pangan', 'Barang', 'Lansia & Anak'];
  const sourceItems = catalogItems && catalogItems.length > 0 ? catalogItems : AID_CATALOG;

  const items = sourceItems.filter((item) => {
    const matchCat = category === 'Semua' || item.category === category;
    const matchQuery =
      item.name.toLowerCase().includes(query.toLowerCase()) ||
      item.shortDesc.toLowerCase().includes(query.toLowerCase());
    return matchCat && matchQuery;
  });

  return (
    <div className="flex-1 bg-[#F7F9F8] flex flex-col">
      <TopHeader title="Pilih Kebutuhan" onBack={onBack} />

      <div className="p-4 space-y-3 flex-1 overflow-y-auto">
        <div className="relative">
          <Search className="w-4 h-4 text-[#6B7E73] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari kebutuhan keluarga..."
            className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-white border border-[#DCE3DF] text-xs font-medium focus:outline-none focus:border-[#147A42]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 transition cursor-pointer ${
                category === cat
                  ? 'bg-[#147A42] text-white'
                  : 'bg-white border border-[#DCE3DF] text-[#4E6156]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2.5 pb-3">
          {items.map((item) => {
            const isSelected = selectedItem.id === item.id;
            return (
              <div
                key={item.id}
                onClick={() => onSelectItem(item)}
                className={`bg-white rounded-2xl p-3 border transition cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? 'border-[#147A42] ring-2 ring-[#147A42]/15'
                    : 'border-[#E5EBE7] asakita-card-shadow'
                }`}
              >
                <div>
                  <div className="w-full h-20 rounded-xl bg-[#F4F7F5] flex items-center justify-center">
                    <AidThumbnail type={item.iconType} size={48} />
                  </div>
                  <p className="text-xs font-extrabold text-[#16221B] mt-2">{item.name}</p>
                  <p className="text-[10.5px] text-[#5F7267] mt-0.5">{item.shortDesc}</p>
                </div>

                <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-[#EFF3F0]">
                  <span className="text-[10px] font-bold text-[#147A42]">
                    Tersedia {item.available}
                  </span>
                  <span
                    className={`w-6.5 h-6.5 rounded-full flex items-center justify-center ${
                      isSelected
                        ? 'bg-[#147A42] text-white'
                        : 'bg-[#EAF6EF] text-[#147A42]'
                    }`}
                  >
                    {isSelected ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="p-4 bg-white border-t border-[#E5EBE7]">
        <button
          type="button"
          onClick={onNext}
          className="w-full py-3.5 rounded-xl bg-[#147A42] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer"
        >
          <span>Lanjut Detail Kebutuhan</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export const HistoryScreen: React.FC<{
  requests: AidRequest[];
  onNavigate: (s: ScreenId) => void;
  onSelectRequest: (req: AidRequest) => void;
  onQuickApply: () => void;
}> = ({ requests, onNavigate, onSelectRequest, onQuickApply }) => {
  const [tab, setTab] = useState<'Semua' | 'Aktif' | 'Selesai'>('Semua');

  const activeList = requests.filter(
    (r) => r.status === 'dikirim' || r.status === 'diajukan' || r.status === 'dikurasi'
  );
  const filtered = requests.filter((r) => {
    if (tab === 'Aktif') return r.status === 'dikirim' || r.status === 'diajukan' || r.status === 'dikurasi';
    if (tab === 'Selesai') return r.status === 'selesai';
    return true;
  });

  const highlighted = activeList[0];

  const badgeStyle = (status: AidRequest['status']) => {
    switch (status) {
      case 'dikirim':
      case 'diajukan':
      case 'dikurasi':
        return 'bg-[#EAF6EF] text-[#147A42]';
      case 'selesai':
        return 'bg-[#E0F2FE] text-[#0369A1]';
      case 'perlu_perbaikan':
        return 'bg-[#FEF3C7] text-[#B45309]';
      case 'ditolak':
        return 'bg-[#FEE2E2] text-[#B91C1C]';
    }
  };

  return (
    <div className="flex-1 bg-[#F7F9F8] flex flex-col">
      <TopHeader title="Riwayat Pengajuan" onBack={() => onNavigate('home')} />

      <div className="p-4 space-y-3.5 flex-1 overflow-y-auto no-scrollbar">
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#EAEFEA]">
          {(['Semua', 'Aktif', 'Selesai'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                tab === t ? 'bg-white text-[#147A42] shadow-2xs' : 'text-[#5A6D62]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {highlighted && tab !== 'Selesai' && (
          <div className="asakita-gradient rounded-2xl p-4 text-white shadow-sm relative overflow-hidden">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-black/15">
                  {highlighted.id} • {highlighted.statusLabel}
                </span>
                <h3 className="text-lg font-extrabold mt-2">
                  {highlighted.status === 'dikirim' ? 'Dikirim!' : 'Diajukan!'}
                </h3>
                <p className="text-[11px] text-white/85 mt-0.5">
                  {highlighted.itemName} • {highlighted.pickupLabel}
                </p>
              </div>
              <GroceryBag3D size={58} />
            </div>
            <button
              type="button"
              onClick={() => onSelectRequest(highlighted)}
              className="mt-3 w-full py-2.5 rounded-xl bg-white text-[#147A42] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>Lacak</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <MyAppealsCard />

        <div className="space-y-2">
          <p className="text-xs font-extrabold text-[#4E6156]">Sebelumnya</p>
          {filtered.map((req) => (
            <button
              key={req.id}
              type="button"
              onClick={() => onSelectRequest(req)}
              className="w-full bg-white rounded-2xl p-3.5 border border-[#E5EBE7] asakita-card-shadow flex items-center justify-between text-left hover:border-[#147A42] transition cursor-pointer"
            >
              <div>
                <p className="text-xs font-extrabold text-[#16221B]">
                  {req.id} • {req.itemName}
                </p>
                <p className="text-[11px] text-[#64786D] mt-0.5">
                  {req.subtitle} • {req.date}
                </p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                  req.backendStatus === 'DIBATALKAN' ? 'bg-[#F3F4F2] text-[#65736C]' : badgeStyle(req.status)
                }`}
              >
                {req.backendStatus === 'DIBATALKAN'
                  ? 'Dibatalkan'
                  : req.status === 'perlu_perbaikan'
                  ? 'Perbaikan'
                  : req.status === 'dikirim'
                  ? 'Dikirim'
                  : req.status === 'selesai'
                  ? 'Selesai'
                  : req.status === 'ditolak'
                  ? 'Ditolak'
                  : 'Diajukan'}
              </span>
            </button>
          ))}
        </div>
      </div>

      <BottomNav active="history" onNavigate={onNavigate} onQuickApply={onQuickApply} />
    </div>
  );
};
