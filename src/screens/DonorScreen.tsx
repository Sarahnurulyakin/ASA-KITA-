import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Clock,
  MapPin,
  Minus,
  Plus,
  Search,
  ShieldCheck,
} from 'lucide-react';
import {
  GiftBox3D,
  GroceryBag3D,
  ParcelPhotoIllustration,
  WarningTriangle3D,
} from '../components/Illustrations';
import { DonorBottomNav, ErrorAlert, ModalSheet, TopHeader } from '../components/ui/Primitives';
import { RoleGuideButton, RoleGuideSheet, useRoleGuide } from '../components/RoleGuide';
import { CatalogItemDto, DistrictDto, DonationListItemDto } from '../api/asakitaApi';
import { ApiError } from '../api/client';
import { DISTRICTS } from '../data/mockData';
import { DonorGiftDraft, DonorNeedCard, ScreenId, UserProfile } from '../types/asakita';

export const DonorHomeScreen: React.FC<{
  user: UserProfile;
  cards: DonorNeedCard[];
  donations?: DonationListItemDto[];
  forceAddModal?: boolean;
  onCloseAddModal?: () => void;
  onSelectCard: (card: DonorNeedCard) => void;
  onStartGift: (kind: 'barang' | 'makanan') => void;
  onNavigate: (s: ScreenId) => void;
  onSwitchToReceiver: () => void;
}> = ({
  user,
  cards,
  donations = [],
  forceAddModal = false,
  onCloseAddModal,
  onSelectCard,
  onStartGift,
  onNavigate,
  onSwitchToReceiver,
}) => {
  const [addModal, setAddModal] = useState(forceAddModal);
  const guide = useRoleGuide('donatur');

  useEffect(() => {
    setAddModal(forceAddModal);
  }, [forceAddModal]);

  const waitingCard = cards.find((c) => c.status === 'menunggu') ?? cards[0];
  const doneCard = cards.find((c) => c.status === 'selesai') ?? cards[1];

  return (
    <div className="flex-1 bg-[#F7F9F8] flex flex-col relative">
      <div className="flex-1 overflow-y-auto no-scrollbar">
        {/* Hero Donatur (4D) */}
        <div className="asakita-gradient text-white px-4 pt-2.5 pb-5 rounded-b-[26px] shadow-sm space-y-2.5">
          <div className="flex items-center justify-between text-[11px] font-bold">
            <button
              type="button"
              onClick={() => onNavigate('donor-profile')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/15 cursor-pointer"
            >
              <MapPin className="w-3 h-3" />
              <span>{user.district.split(',')[0]}</span>
              <ChevronDown className="w-3 h-3" />
            </button>

            <div className="flex items-center gap-2">
              <RoleGuideButton onClick={guide.show} />
              <button
                type="button"
                onClick={() => onNavigate('donor-profile')}
                className="h-8 px-2.5 rounded-full bg-black/15 text-[10.5px] font-bold cursor-pointer"
              >
                Mode Ikhlas
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <div>
              <p className="text-xs text-white/85 font-medium">Assalamu&apos;alaikum,</p>
              <h2 className="text-[20px] font-extrabold leading-tight">
                {user.anonymousDonorMode ? 'Hamba Allah' : user.fullName}
              </h2>
            </div>
            <GiftBox3D size={72} />
          </div>

          <p className="text-[10.5px] font-bold text-white/85">
            0 Leaderboard • ● Anonim {user.anonymousDonorMode ? 'Aktif' : 'Nonaktif'}
          </p>

          <button
            type="button"
            onClick={() => onNavigate('donor-matching')}
            className="w-full px-3.5 py-2.5 rounded-xl bg-white text-[#64786D] text-xs font-medium flex items-center justify-between shadow-xs cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Search className="w-3.5 h-3.5" />
              <span>Cari hibah &amp; penyaluran…</span>
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-[#147A42]" />
          </button>
        </div>

        <div className="p-4 space-y-3.5">
          {/* 1 Hasil Matching Siap Ditinjau */}
          {waitingCard && (
            <button
              type="button"
              onClick={() => {
                onSelectCard(waitingCard);
                onNavigate('donor-review');
              }}
              className="w-full bg-[#EDF8F1] rounded-2xl p-3.5 border border-[#CBE4D4] text-left hover:border-[#147A42] transition cursor-pointer"
            >
              <p className="text-xs font-extrabold text-[#147A42]">
                1 Hasil Matching Siap Ditinjau
              </p>
              <div className="flex items-center justify-between mt-1">
                <span className="text-[11.5px] font-bold text-[#1E3B2B]">
                  {waitingCard.initials} • Skor {waitingCard.score}
                </span>
                <span className="text-[11.5px] font-extrabold text-[#147A42] flex items-center gap-1">
                  Tinjau Sitr <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </button>
          )}

          {/* Aksi berbagi 2 kolom */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onStartGift('barang')}
              className="bg-white rounded-2xl p-3 border border-[#E5EBE7] asakita-card-shadow text-left hover:border-[#147A42] transition cursor-pointer"
            >
              <p className="text-xs font-extrabold text-[#16221B]">Hibah Barang</p>
              <div className="mt-2 flex justify-end">
                <GiftBox3D size={52} />
              </div>
            </button>

            <button
              type="button"
              onClick={() => onStartGift('makanan')}
              className="bg-white rounded-2xl p-3 border border-[#E5EBE7] asakita-card-shadow text-left hover:border-[#147A42] transition cursor-pointer"
            >
              <p className="text-xs font-extrabold text-[#16221B]">Hibah Makanan</p>
              <div className="mt-2 flex justify-end">
                <GroceryBag3D size={52} />
              </div>
            </button>
          </div>

          {/* Hibah terkini */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold text-[#16221B]">Hibah terkini</h3>
              <button
                type="button"
                onClick={onSwitchToReceiver}
                className="text-[11px] font-bold text-[#147A42] cursor-pointer"
              >
                Mode Penerima →
              </button>
            </div>

            {waitingCard && (
              <button
                type="button"
                onClick={() => {
                  onSelectCard(waitingCard);
                  onNavigate('donor-review');
                }}
                className="w-full bg-white rounded-2xl p-3.5 border border-[#E5EBE7] asakita-card-shadow text-left hover:border-[#147A42] transition cursor-pointer"
              >
                <p className="text-xs font-extrabold text-[#16221B]">
                  {waitingCard.hibahCode} • Dicocokkan
                </p>
                <p className="text-[11px] text-[#5B6E63] mt-0.5">{waitingCard.summary}</p>
              </button>
            )}

            {doneCard && (
              <button
                type="button"
                onClick={() => {
                  onSelectCard(doneCard);
                  onNavigate('donor-done');
                }}
                className="w-full bg-white rounded-2xl p-3.5 border border-[#E5EBE7] asakita-card-shadow text-left hover:border-[#147A42] transition cursor-pointer"
              >
                <p className="text-xs font-extrabold text-[#16221B]">
                  {doneCard.hibahCode} • Selesai
                </p>
                <p className="text-[11px] text-[#5B6E63] mt-0.5">{doneCard.summary}</p>
              </button>
            )}

            {donations.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <p className="text-[11px] font-bold text-[#5B6E63]">
                  Hibah Terdaftar ({donations.length})
                </p>
                {donations.slice(0, 3).map((d) => (
                  <div
                    key={d.id}
                    className="bg-white rounded-xl p-3 border border-[#E5EBE7] flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-extrabold text-[#16221B]">
                        #HIB-{d.id.slice(-4).toUpperCase()} • {d.item.name}
                      </p>
                      <p className="text-[10.5px] text-[#5B6E63]">
                        {d.qtyTotal} {d.item.unit} • {d.preferredMethod}
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-[#EAF6EF] text-[#147A42] text-[10px] font-extrabold">
                      {d.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <DonorBottomNav
        active="home"
        onNavigate={onNavigate}
        onQuickGift={() => setAddModal(true)}
      />

      {/* 4D-Modal-Add */}
      <ModalSheet
        open={addModal}
        onClose={() => {
          setAddModal(false);
          onCloseAddModal?.();
        }}
        title="Apa yang Ingin Dibagikan?"
        position="bottom"
      >
        <div className="space-y-3">
          <p className="text-xs text-[#5B6E63]">Sekecil apa pun, manfaatnya berarti.</p>

          <button
            type="button"
            onClick={() => {
              setAddModal(false);
              onCloseAddModal?.();
              onStartGift('barang');
            }}
            className="w-full p-3.5 rounded-2xl bg-[#F7F9F8] border border-[#E5EBE7] hover:border-[#147A42] flex items-center gap-3 text-left transition cursor-pointer"
          >
            <GiftBox3D size={64} />
            <div>
              <p className="text-sm font-extrabold text-[#16221B]">Hibah Barang Layak</p>
              <p className="text-[11px] text-[#5B6E63] mt-0.5">
                Sembako, pakaian &amp; perlengkapan
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setAddModal(false);
              onCloseAddModal?.();
              onStartGift('makanan');
            }}
            className="w-full p-3.5 rounded-2xl bg-[#F7F9F8] border border-[#E5EBE7] hover:border-[#147A42] flex items-center gap-3 text-left transition cursor-pointer"
          >
            <GroceryBag3D size={64} />
            <div>
              <p className="text-sm font-extrabold text-[#16221B]">Hibah Makanan Layak</p>
              <p className="text-[11px] text-[#5B6E63] mt-0.5">
                Pangan aman, halal &amp; tersegel
              </p>
            </div>
          </button>

          <p className="text-center text-[10.5px] text-[#7A8C82] pt-1">
            Tanpa uang, pembayaran, atau zakat.
          </p>
        </div>
      </ModalSheet>
      <RoleGuideSheet role="donatur" open={guide.open} onClose={guide.close} />
    </div>
  );
};

export const DonorFormGoodsScreen: React.FC<{
  draft: DonorGiftDraft;
  catalogItems?: CatalogItemDto[];
  districts?: DistrictDto[];
  photoFile?: File | null;
  onSelectPhoto?: (f: File | null) => void;
  onChange: (patch: Partial<DonorGiftDraft>) => void;
  onSwitchKind: (kind: 'barang' | 'makanan') => void;
  onBack: () => void;
  onNext: () => void;
}> = ({
  draft,
  catalogItems = [],
  districts = [],
  photoFile,
  onSelectPhoto,
  onChange,
  onSwitchKind,
  onBack,
  onNext,
}) => {
  const goodsItems = catalogItems.filter((c) => c.kind === 'BARANG');
  const districtNames =
    districts.length > 0 ? districts.map((d) => `${d.name} (${d.regency})`) : DISTRICTS;

  return (
  <div className="flex-1 bg-[#F7F9F8] flex flex-col">
    <TopHeader title="Hibah Barang" onBack={onBack} />

    <div className="flex-1 p-4 space-y-3 overflow-y-auto">
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onSwitchKind('barang')}
          className="py-2.5 rounded-xl bg-[#147A42] text-white text-xs font-bold cursor-pointer"
        >
          Barang
        </button>
        <button
          type="button"
          onClick={() => onSwitchKind('makanan')}
          className="py-2.5 rounded-xl bg-white border border-[#DCE3DF] text-[#4E6156] text-xs font-bold cursor-pointer"
        >
          Makanan
        </button>
      </div>

      <div className="bg-white rounded-2xl p-3 border border-[#CFE3D6] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-20 h-16 rounded-xl overflow-hidden shrink-0">
            <ParcelPhotoIllustration />
          </div>
          <div>
            <p className="text-xs font-extrabold text-[#147A42]">
              {photoFile ? `Foto: ${photoFile.name} ✓` : 'Foto paket barang ✓'}
            </p>
            <p className="text-[11px] text-[#5B6E63] mt-0.5">Barang bersih &amp; layak</p>
          </div>
        </div>
        <label className="text-[11px] font-bold text-[#147A42] hover:underline cursor-pointer shrink-0">
          <span>Pilih</span>
          <input
            type="file"
            accept="image/jpeg,image/png"
            className="hidden"
            onChange={(e) => onSelectPhoto?.(e.target.files?.[0] ?? null)}
          />
        </label>
      </div>

      {goodsItems.length > 0 && (
        <div>
          <label className="block text-[11px] font-bold text-[#2B3D32] mb-1">
            Kategori Katalog
          </label>
          <select
            value={draft.catalogItemId || goodsItems[0].id}
            onChange={(e) => {
              const found = goodsItems.find((g) => g.id === e.target.value);
              if (found) {
                onChange({
                  catalogItemId: found.id,
                  name: found.name,
                  unit: found.unit,
                });
              }
            }}
            className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#DCE3DF] text-xs font-semibold focus:outline-none focus:border-[#147A42]"
          >
            {goodsItems.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name} ({g.unit})
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label className="block text-[11px] font-bold text-[#2B3D32] mb-1">Nama / Catatan Barang</label>
        <input
          type="text"
          value={draft.name}
          onChange={(e) => onChange({ name: e.target.value })}
          className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#DCE3DF] text-xs font-semibold focus:outline-none focus:border-[#147A42]"
        />
      </div>

      <div>
        <label className="block text-[11px] font-bold text-[#2B3D32] mb-1">Kondisi barang</label>
        <select
          value={draft.condition.toLowerCase().includes('baru') ? 'BARU' : 'LAYAK_PAKAI'}
          onChange={(e) =>
            onChange({
              condition:
                e.target.value === 'BARU'
                  ? 'Baru • kemasan utuh & tersegel'
                  : 'Layak pakai • bersih & terawat',
            })
          }
          className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#DCE3DF] text-xs font-semibold focus:outline-none focus:border-[#147A42]"
        >
          <option value="BARU">Baru • kemasan utuh &amp; tersegel</option>
          <option value="LAYAK_PAKAI">Layak pakai • bersih &amp; terawat</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl p-3.5 border border-[#E5EBE7] space-y-2">
        <p className="text-[11px] font-bold text-[#2B3D32]">Jumlah</p>
        <div className="flex items-center justify-between bg-[#F7F9F8] rounded-xl p-1.5 border border-[#E1E8E4]">
          <button
            type="button"
            onClick={() => onChange({ qty: Math.max(1, draft.qty - 1) })}
            className="w-8 h-8 rounded-lg bg-white border border-[#D4E2D9] flex items-center justify-center cursor-pointer"
          >
            <Minus className="w-4 h-4" />
          </button>
          <span className="text-xs font-extrabold text-[#16221B]">
            {draft.qty} {draft.unit}
          </span>
          <button
            type="button"
            onClick={() => onChange({ qty: draft.qty + 1 })}
            className="w-8 h-8 rounded-lg bg-[#147A42] text-white flex items-center justify-center cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div>
        <label className="block text-[11px] font-bold text-[#2B3D32] mb-1">
          Lokasi penjemputan
        </label>
        <select
          value={districts.length > 0 ? draft.districtId || districts[0].id : draft.district}
          onChange={(e) => {
            if (districts.length > 0) {
              const d = districts.find((x) => x.id === e.target.value);
              onChange({
                districtId: e.target.value,
                district: d ? `${d.name} (${d.regency})` : draft.district,
              });
            } else {
              onChange({ district: e.target.value });
            }
          }}
          className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#DCE3DF] text-xs font-semibold focus:outline-none focus:border-[#147A42]"
        >
          {districts.length > 0
            ? districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.regency})
                </option>
              ))
            : districtNames.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
        </select>
      </div>

      <div>
        <label className="block text-[11px] font-bold text-[#2B3D32] mb-1">
          Alamat lengkap penjemputan (dienkripsi)
        </label>
        <input
          type="text"
          value={draft.pickupAddress ?? 'Jl. Manisi No. 12, Cibiru, Bandung'}
          onChange={(e) => onChange({ pickupAddress: e.target.value })}
          className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#DCE3DF] text-xs font-semibold focus:outline-none focus:border-[#147A42]"
        />
      </div>
    </div>

    <div className="p-4 bg-white border-t border-[#E5EBE7] space-y-2">
      <button
        type="button"
        onClick={onNext}
        className="w-full py-3.5 rounded-xl bg-[#147A42] text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
      >
        <span>Lanjut Metode</span>
        <ArrowRight className="w-4 h-4" />
      </button>
      <p className="text-center text-[10px] text-[#6E8075]">
        Tanpa transaksi uang. Foto hanya barang, tanpa wajah.
      </p>
    </div>
  </div>
  );
};

export const DonorFormFoodScreen: React.FC<{
  draft: DonorGiftDraft;
  catalogItems?: CatalogItemDto[];
  districts?: DistrictDto[];
  onChange: (patch: Partial<DonorGiftDraft>) => void;
  onSwitchKind: (kind: 'barang' | 'makanan') => void;
  forceSafetyModal?: boolean;
  onCloseSafetyModal?: () => void;
  onBack: () => void;
  onNext: () => void;
}> = ({
  draft,
  catalogItems = [],
  districts = [],
  onChange,
  onSwitchKind,
  forceSafetyModal = false,
  onCloseSafetyModal,
  onBack,
  onNext,
}) => {
  const [safetyModal, setSafetyModal] = useState(forceSafetyModal);
  const foodItems = catalogItems.filter((c) => c.kind === 'MAKANAN');

  useEffect(() => {
    setSafetyModal(forceSafetyModal);
  }, [forceSafetyModal]);

  const handleNext = () => {
    if (draft.hoursRemaining < 2 || !draft.halalHygienic || !draft.sealed) {
      setSafetyModal(true);
      return;
    }
    onNext();
  };

  return (
    <div className="flex-1 bg-[#F7F9F8] flex flex-col relative">
      <TopHeader title="Hibah Makanan" onBack={onBack} />

      <div className="flex-1 p-4 space-y-3 overflow-y-auto">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onSwitchKind('barang')}
            className="py-2.5 rounded-xl bg-white border border-[#DCE3DF] text-[#4E6156] text-xs font-bold cursor-pointer"
          >
            Barang
          </button>
          <button
            type="button"
            onClick={() => onSwitchKind('makanan')}
            className="py-2.5 rounded-xl bg-[#147A42] text-white text-xs font-bold cursor-pointer"
          >
            Makanan
          </button>
        </div>

        <div className="bg-white rounded-2xl p-3 border border-[#E5EBE7] flex items-center gap-3">
          <GroceryBag3D size={64} />
          <div>
            <p className="text-xs font-extrabold text-[#16221B]">Pangan layak &amp; aman</p>
            <p className="text-[11px] text-[#5B6E63] mt-0.5">Dikurasi sebelum tersalur</p>
          </div>
        </div>

        {foodItems.length > 0 && (
          <div>
            <label className="block text-[11px] font-bold text-[#2B3D32] mb-1">
              Jenis Pangan Katalog
            </label>
            <select
              value={draft.catalogItemId || foodItems[0].id}
              onChange={(e) => {
                const found = foodItems.find((g) => g.id === e.target.value);
                if (found) {
                  onChange({
                    catalogItemId: found.id,
                    name: found.name,
                    unit: found.unit,
                  });
                }
              }}
              className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#DCE3DF] text-xs font-semibold focus:outline-none focus:border-[#147A42]"
            >
              {foodItems.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name} ({g.unit})
                </option>
              ))}
            </select>
          </div>
        )}

        {districts.length > 0 && (
          <div>
            <label className="block text-[11px] font-bold text-[#2B3D32] mb-1">
              Lokasi penjemputan
            </label>
            <select
              value={draft.districtId || districts[0].id}
              onChange={(e) => {
                const d = districts.find((x) => x.id === e.target.value);
                onChange({
                  districtId: e.target.value,
                  district: d ? `${d.name} (${d.regency})` : draft.district,
                });
              }}
              className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#DCE3DF] text-xs font-semibold focus:outline-none focus:border-[#147A42]"
            >
              {districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.regency})
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-[11px] font-bold text-[#2B3D32] mb-1">Nama Makanan</label>
          <input
            type="text"
            value={draft.name}
            onChange={(e) => onChange({ name: e.target.value })}
            className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#DCE3DF] text-xs font-semibold focus:outline-none focus:border-[#147A42]"
          />
        </div>

        <div className="bg-white rounded-2xl p-3.5 border border-[#E5EBE7] space-y-2">
          <p className="text-[11px] font-bold text-[#2B3D32]">Jumlah</p>
          <div className="flex items-center justify-between bg-[#F7F9F8] rounded-xl p-1.5 border border-[#E1E8E4]">
            <button
              type="button"
              onClick={() => onChange({ qty: Math.max(1, draft.qty - 1) })}
              className="w-8 h-8 rounded-lg bg-white border border-[#D4E2D9] flex items-center justify-center cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="text-xs font-extrabold text-[#16221B]">
              {draft.qty} {draft.unit}
            </span>
            <button
              type="button"
              onClick={() => onChange({ qty: draft.qty + 1 })}
              className="w-8 h-8 rounded-lg bg-[#147A42] text-white flex items-center justify-center cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="bg-[#EEF8F2] rounded-2xl p-3.5 border border-[#CFE3D6] flex items-center justify-between">
          <div>
            <p className="text-xs font-extrabold text-[#147A42]">
              Batas Layak Konsumsi: 19:00 WIB
            </p>
            <p className="text-[11px] text-[#355A45] mt-0.5">
              Sisa {draft.hoursRemaining} Jam • Disiapkan hari ini, 14:00
            </p>
          </div>
          <Clock className="w-5 h-5 text-[#147A42]" />
        </div>

        <div className="bg-white rounded-2xl p-3 border border-[#E5EBE7] space-y-2">
          <label className="flex items-center gap-2.5 text-xs font-bold text-[#16221B] cursor-pointer">
            <input
              type="checkbox"
              checked={draft.halalHygienic}
              onChange={(e) => onChange({ halalHygienic: e.target.checked })}
              className="accent-[#147A42] w-4 h-4"
            />
            <span>Halal &amp; Higienis</span>
          </label>
          <label className="flex items-center gap-2.5 text-xs font-bold text-[#16221B] cursor-pointer">
            <input
              type="checkbox"
              checked={draft.sealed}
              onChange={(e) => onChange({ sealed: e.target.checked })}
              className="accent-[#147A42] w-4 h-4"
            />
            <span>Kemasan Tersegel</span>
          </label>
        </div>
      </div>

      <div className="p-4 bg-white border-t border-[#E5EBE7] space-y-2">
        <button
          type="button"
          onClick={handleNext}
          className="w-full py-3.5 rounded-xl bg-[#147A42] text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>Lanjut Metode</span>
          <ArrowRight className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setSafetyModal(true)}
          className="w-full text-center text-[11px] font-bold text-[#D97706] cursor-pointer"
        >
          Contoh: sisa &lt; 2 jam / belum tersegel
        </button>
      </div>

      {/* 4D-2-Err */}
      <ModalSheet
        open={safetyModal}
        onClose={() => {
          setSafetyModal(false);
          onCloseSafetyModal?.();
        }}
        title="Keamanan Pangan Utama"
      >
        <div className="flex flex-col items-center text-center space-y-3">
          <WarningTriangle3D size={64} />
          <div className="w-full rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3 text-left">
            <p className="text-xs font-bold text-[#B91C1C]">Batas waktu &lt; 2 jam</p>
            <p className="text-[11px] text-[#991B1B] mt-0.5">
              Contoh tidak valid: sisa 1 jam 30 menit.
            </p>
          </div>
          <p className="text-xs text-[#55695E] leading-relaxed">
            Demi keamanan pangan, minimal sisa waktu 2 jam &amp; kemasan wajib tersegel. Perbaiki
            waktu atau kelayakan sebelum melanjutkan.
          </p>
          <button
            type="button"
            onClick={() => {
              onChange({ hoursRemaining: 5, halalHygienic: true, sealed: true });
              setSafetyModal(false);
              onCloseSafetyModal?.();
            }}
            className="w-full py-3 rounded-xl bg-[#147A42] text-white font-bold text-sm cursor-pointer"
          >
            Perbaiki
          </button>
        </div>
      </ModalSheet>
    </div>
  );
};

export const DonorMethodScreen: React.FC<{
  draft: DonorGiftDraft;
  onChange: (patch: Partial<DonorGiftDraft>) => void;
  onBack: () => void;
  onSubmit: () => Promise<void> | void;
}> = ({ draft, onChange, onBack, onSubmit }) => {
  const [err, setErr] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    setErr(null);
    setSubmitting(true);
    try {
      await onSubmit();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Gagal mendaftarkan hibah ke server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
  <div className="flex-1 bg-[#F7F9F8] flex flex-col">
    <TopHeader title="Metode Penyaluran" onBack={onBack} />

    <div className="flex-1 p-4 space-y-3 overflow-y-auto">
      <div>
        <h2 className="text-[17px] font-extrabold text-[#16221B]">Pilih cara paling nyaman.</h2>
        <p className="text-[11px] text-[#5B6E63] mt-0.5">
          Mitra terverifikasi membantu barang tiba dengan aman.
        </p>
      </div>

      {err && <ErrorAlert title="Pendaftaran Hibah Gagal" message={err} />}

      <div className="bg-white rounded-2xl p-3 border border-[#E5EBE7] flex items-center gap-3">
        <GiftBox3D size={58} />
        <div>
          <p className="text-xs font-extrabold text-[#147A42]">{draft.name}</p>
          <p className="text-xs font-bold text-[#16221B] mt-0.5">
            {draft.qty} {draft.unit} • Siap dikurasi
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onChange({ method: 'kurir' })}
        className={`w-full p-3.5 rounded-2xl border text-left flex items-start gap-3 cursor-pointer ${
          draft.method === 'kurir' ? 'bg-[#EAF6EF] border-[#147A42]' : 'bg-white border-[#E5EBE7]'
        }`}
      >
        <span
          className={`w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center shrink-0 ${
            draft.method === 'kurir' ? 'border-[#147A42] bg-[#147A42]' : 'border-[#BACAC0]'
          }`}
        >
          {draft.method === 'kurir' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
        </span>
        <div>
          <p className="text-xs font-extrabold text-[#16221B]">Diatur ASA KITA (Metode 2)</p>
          <p className="text-[11px] text-[#5B6E63] mt-0.5">
            Penjemputan kurir setelah kurasi. Privasi Sitr maksimal.
          </p>
        </div>
      </button>

      <button
        type="button"
        onClick={() => onChange({ method: 'posko' })}
        className={`w-full p-3.5 rounded-2xl border text-left flex items-start gap-3 cursor-pointer ${
          draft.method === 'posko' ? 'bg-[#EAF6EF] border-[#147A42]' : 'bg-white border-[#E5EBE7]'
        }`}
      >
        <span
          className={`w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center shrink-0 ${
            draft.method === 'posko' ? 'border-[#147A42] bg-[#147A42]' : 'border-[#BACAC0]'
          }`}
        >
          {draft.method === 'posko' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
        </span>
        <div>
          <p className="text-xs font-extrabold text-[#16221B]">Donatur Mengirim (Metode 1)</p>
          <p className="text-[11px] text-[#5B6E63] mt-0.5">
            Antar langsung atau kurir pribadi ke lokasi organisasi setelah disetujui.
          </p>
        </div>
      </button>

      <div>
        <label className="block text-[11px] font-bold text-[#2B3D32] mb-1">Jadwal kesiapan</label>
        <input
          type="text"
          value={draft.schedule}
          onChange={(e) => onChange({ schedule: e.target.value })}
          className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#DCE3DF] text-xs font-semibold focus:outline-none focus:border-[#147A42]"
        />
      </div>

      <label className="flex items-start gap-2.5 p-3 rounded-2xl bg-white border border-[#E5EBE7] cursor-pointer">
        <input
          type="checkbox"
          checked={draft.guaranteed}
          onChange={(e) => onChange({ guaranteed: e.target.checked })}
          className="mt-0.5 accent-[#147A42] w-4 h-4"
        />
        <div>
          <p className="text-xs font-bold text-[#16221B]">Saya menjamin kelayakan hibah</p>
          <p className="text-[10.5px] text-[#5B6E63] mt-0.5">
            Barang/pangan tidak diperjualbelikan. Mode anonim dapat digunakan.
          </p>
        </div>
      </label>
    </div>

    <div className="p-4 bg-white border-t border-[#E5EBE7]">
      <button
        type="button"
        disabled={!draft.guaranteed || submitting}
        onClick={handleSubmit}
        className="w-full py-3.5 rounded-xl bg-[#147A42] disabled:opacity-50 text-white font-bold text-sm cursor-pointer"
      >
        {submitting ? 'Mengunggah & Mendaftarkan...' : 'Daftarkan Hibah'}
      </button>
    </div>
  </div>
  );
};

export const DonorSubmittedScreen: React.FC<{
  donationCode?: string;
  draft: DonorGiftDraft;
  onNavigate: (s: ScreenId) => void;
}> = ({ donationCode = '#HIB-905', draft, onNavigate }) => {
  const steps = ['Diajukan', 'Verifikasi', 'Dikirim', 'Selesai'];

  return (
    <div className="flex-1 bg-[#F7F9F8] flex flex-col justify-between">
      <div className="asakita-gradient text-white rounded-b-[28px] pb-6 pt-1 px-3 text-center shadow-sm">
        <TopHeader title="Beranda" light onBack={() => onNavigate('donor-home')} />
        <div className="flex flex-col items-center mt-1">
          <GiftBox3D size={86} />
          <h2 className="text-xl font-extrabold mt-1.5">Terdaftar!</h2>
          <p className="text-[11px] text-white/85 mt-1">{donationCode} • Menunggu Kurasi Admin</p>

          <div className="grid grid-cols-4 gap-1.5 w-full mt-4 px-1">
            {steps.map((st, idx) => (
              <div
                key={st}
                className={`py-1 rounded-full text-[10px] font-bold flex items-center justify-center gap-1 ${
                  idx === 0 ? 'bg-white text-[#147A42]' : 'bg-black/15 text-white/80'
                }`}
              >
                {idx === 0 && <Check className="w-3 h-3" />}
                <span>{st}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="p-4 space-y-3 my-auto">
        <div className="bg-white rounded-2xl p-4 border border-[#E5EBE7] asakita-card-shadow">
          <p className="text-xs font-extrabold text-[#16221B]">Hibah Anda siap ditinjau</p>
          <p className="text-xs text-[#55695E] mt-1">
            Metode: {draft.method === 'kurir' ? 'Jemput Kurir Relawan' : 'Antar ke Posko Mitra'}
            <br />
            Kesiapan: {draft.schedule}
          </p>
        </div>

        <div className="bg-[#EEF8F2] rounded-2xl p-3.5 border border-[#CFE3D6] flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 text-[#147A42] shrink-0 mt-0.5" />
          <p className="text-[11px] text-[#355A45] leading-relaxed">
            Kurator memeriksa kelayakan dan mencocokkan kebutuhan secara objektif. Anda meninjau
            Sitr sebelum menyetujui.
          </p>
        </div>
      </div>

      <div className="p-4 space-y-2 bg-white border-t border-[#E5EBE7]">
        <button
          type="button"
          onClick={() => onNavigate('donor-matching')}
          className="w-full py-3 rounded-xl bg-[#147A42] text-white font-bold text-sm cursor-pointer"
        >
          Pantau Hasil Matching
        </button>
        <button
          type="button"
          onClick={() => onNavigate('donor-home')}
          className="w-full py-3 rounded-xl border border-[#DCE3DF] text-[#147A42] font-bold text-sm cursor-pointer"
        >
          Kembali ke Beranda
        </button>
      </div>
    </div>
  );
};
