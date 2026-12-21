import { HelpCenterCard } from '../components/HelpCenter';
import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Image as ImageIcon,
  Lock,
} from 'lucide-react';
import {
  CheckBadge3D,
  GroceryBag3D,
  HeartLock3D,
  ParcelPhotoIllustration,
} from '../components/Illustrations';
import {
  DonorBottomNav,
  ErrorAlert,
  ModalSheet,
  ToggleSwitch,
  TopHeader,
} from '../components/ui/Primitives';
import { asakitaApi, ShipmentViewDto } from '../api/asakitaApi';
import { ProofReuploadCard } from '../components/ProofReupload';
import { ApiError } from '../api/client';
import { DonorNeedCard, ScreenId, UserProfile } from '../types/asakita';

export const DonorMatchingListScreen: React.FC<{
  cards: DonorNeedCard[];
  onSelectCard: (c: DonorNeedCard) => void;
  onNavigate: (s: ScreenId) => void;
  onQuickGift: () => void;
}> = ({ cards, onSelectCard, onNavigate, onQuickGift }) => {
  const [tab, setTab] = useState<'menunggu' | 'berjalan' | 'selesai'>('menunggu');
  const waitingCard = cards.find((c) => c.status === 'menunggu') ?? cards[0];
  const activeCard = cards.find((c) => c.status === 'berjalan') ?? waitingCard;
  const doneCard = cards.find((c) => c.status === 'selesai') ?? cards[1] ?? cards[0];

  return (
    <div className="flex-1 bg-[#F7F9F8] flex flex-col">
      <TopHeader title="Hasil Matching" onBack={() => onNavigate('donor-home')} />

      <div className="flex-1 p-4 space-y-3.5 overflow-y-auto no-scrollbar">
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#EAEFEA]">
          {[
            { id: 'menunggu' as const, label: 'Menunggu (1)' },
            { id: 'berjalan' as const, label: 'Berjalan' },
            { id: 'selesai' as const, label: 'Selesai' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`py-2 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                tab === t.id ? 'bg-white text-[#147A42] shadow-2xs' : 'text-[#5A6D62]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <h2 className="text-[18px] font-extrabold text-[#16221B] leading-snug">
          Dipilih secara adil,
          <br />
          dijaga secara pribadi.
        </h2>

        {tab === 'menunggu' && waitingCard && (
          <div className="bg-white rounded-2xl p-4 border border-[#CFE3D6] asakita-card-shadow space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#EAF6EF] text-[#147A42] font-extrabold text-sm flex items-center justify-center shrink-0">
                {waitingCard.initials.replace(/[^A-Z.]/g, '').slice(0, 4)}
              </div>
              <div>
                <p className="text-xs font-extrabold text-[#16221B]">
                  {waitingCard.initials} (Tersamar)
                </p>
                <p className="text-[11px] text-[#5B6E63]">
                  {waitingCard.district} • {waitingCard.distanceKm}
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-[#F4F9F6] border border-[#DCEADF] p-3">
              <p className="text-xs font-extrabold text-[#147A42]">
                Skor Kebutuhan {waitingCard.score} / 100
              </p>
              <p className="text-[11px] text-[#4E6156] mt-0.5">
                Prioritas objektif • Dikurasi Admin
              </p>
            </div>

            <div>
              <p className="text-xs font-bold text-[#16221B]">
                {waitingCard.hibahCode} ↔ {waitingCard.code}
              </p>
              <p className="text-[11px] text-[#5B6E63]">{waitingCard.itemName}</p>
            </div>

            <button
              type="button"
              onClick={() => {
                onSelectCard(waitingCard);
                onNavigate('donor-review');
              }}
              className="w-full py-3 rounded-xl bg-[#147A42] text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>Tinjau Sitr</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {(tab === 'menunggu' || tab === 'berjalan') && activeCard && (
          <button
            type="button"
            onClick={() => {
              onSelectCard(activeCard);
              onNavigate('donor-contact');
            }}
            className="w-full bg-white rounded-2xl p-3.5 border border-[#E5EBE7] asakita-card-shadow text-left hover:border-[#147A42] transition cursor-pointer"
          >
            <p className="text-xs font-extrabold text-[#16221B]">
              Berjalan • {activeCard.hibahCode}
            </p>
            <p className="text-[11px] text-[#5B6E63] mt-0.5">Kontak terbatas &amp; bukti kirim</p>
          </button>
        )}

        {(tab === 'menunggu' || tab === 'selesai') && doneCard && (
          <button
            type="button"
            onClick={() => {
              onSelectCard(doneCard);
              onNavigate('donor-done');
            }}
            className="w-full bg-white rounded-2xl p-3.5 border border-[#E5EBE7] asakita-card-shadow text-left hover:border-[#147A42] transition cursor-pointer"
          >
            <p className="text-xs font-extrabold text-[#16221B]">Selesai • {doneCard.hibahCode}</p>
            <p className="text-[11px] text-[#5B6E63] mt-0.5">Bukti dua sisi &amp; doa</p>
          </button>
        )}
      </div>

      <DonorBottomNav
        active="matching"
        onNavigate={onNavigate}
        onQuickGift={onQuickGift}
      />
    </div>
  );
};

export const DonorReviewSitrScreen: React.FC<{
  card: DonorNeedCard;
  forceConfirmModal?: boolean;
  onCloseConfirmModal?: () => void;
  onBack: () => void;
  onApprove: (method: 'METODE_1' | 'METODE_2') => Promise<void> | void;
  onReject: () => void;
}> = ({
  card,
  forceConfirmModal = false,
  onCloseConfirmModal,
  onBack,
  onApprove,
  onReject,
}) => {
  const [confirmModal, setConfirmModal] = useState(forceConfirmModal);
  const [deliveryMethod, setDeliveryMethod] = useState<'METODE_1' | 'METODE_2'>('METODE_1');
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    setConfirmModal(forceConfirmModal);
  }, [forceConfirmModal]);

  const bars = [
    { label: 'U • Urgensi', val: card.scoreBreakdown.u },
    { label: 'K • Kerentanan', val: card.scoreBreakdown.k },
    { label: 'L • Lokasi', val: card.scoreBreakdown.l },
    { label: 'P • Pemerataan', val: card.scoreBreakdown.p },
  ];

  return (
    <div className="flex-1 bg-[#F7F9F8] flex flex-col relative">
      <TopHeader title="Tinjau Sitr" onBack={onBack} />

      <div className="flex-1 p-4 space-y-3 overflow-y-auto">
        <div className="bg-white rounded-2xl p-3.5 border border-[#E5EBE7] asakita-card-shadow flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#EAF6EF] text-[#147A42] font-extrabold text-sm flex items-center justify-center">
            {card.initials.replace(/[^A-Z.]/g, '').slice(0, 4)}
          </div>
          <div>
            <p className="text-xs font-extrabold text-[#16221B]">{card.initials} (Tersamar)</p>
            <p className="text-[11px] text-[#5B6E63]">
              {card.district} • {card.distanceKm}
            </p>
          </div>
        </div>

        {/* Skor Kebutuhan S */}
        <div className="bg-white rounded-2xl p-4 border border-[#E5EBE7] asakita-card-shadow space-y-2.5">
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-[#147A42]">{card.score}</span>
            <div>
              <p className="text-xs font-extrabold text-[#16221B]">/ 100</p>
              <p className="text-[10.5px] font-semibold text-[#5B6E63]">Skor Kebutuhan S</p>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            {bars.map((b) => (
              <div key={b.label} className="flex items-center gap-2 text-[11px]">
                <span className="w-28 font-semibold text-[#304539] shrink-0">{b.label}</span>
                <div className="flex-1 h-2 rounded-full bg-[#EAEFEA] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#147A42]"
                    style={{ width: `${b.val}%` }}
                  />
                </div>
                <span className="w-6 text-right font-extrabold text-[#16221B]">{b.val}</span>
              </div>
            ))}
          </div>

          <div className="pt-1 border-t border-[#EFF3F0] space-y-0.5">
            <p className="text-[11px] font-bold text-[#147A42]">
              S = 0,35U + 0,25K + 0,20L + 0,20P
            </p>
            <p className="text-[10px] text-[#6E8075]">
              88,1 dibulatkan menjadi 88 • bukan peringkat publik
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-3.5 border border-[#E5EBE7]">
          <p className="text-xs font-extrabold text-[#16221B]">Alasan kurasi</p>
          <p className="text-[11.5px] text-[#55695E] mt-1 leading-relaxed">
            {card.curationReason}
          </p>
        </div>

        <div className="bg-[#EEF8F2] rounded-2xl p-3.5 border border-[#CFE3D6] flex items-start gap-2.5">
          <Lock className="w-4 h-4 text-[#147A42] shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-extrabold text-[#147A42]">Kontak masih terkunci</p>
            <p className="text-[11px] text-[#355A45] mt-0.5">
              Hanya kontak posko/kurir dibuka terbatas setelah Anda Setuju.
            </p>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-2 bg-white border-t border-[#E5EBE7]">
        <button
          type="button"
          onClick={() => setConfirmModal(true)}
          className="w-full py-3 rounded-xl bg-[#147A42] text-white font-bold text-sm cursor-pointer"
        >
          Setujui Penyaluran
        </button>
        <button
          type="button"
          onClick={onReject}
          className="w-full py-3 rounded-xl border border-[#DCE3DF] text-[#DC2626] font-bold text-sm cursor-pointer"
        >
          Tolak
        </button>
      </div>

      {/* 4D-5-Confirm Modal */}
      <ModalSheet
        open={confirmModal}
        onClose={() => {
          setConfirmModal(false);
          onCloseConfirmModal?.();
        }}
        title={`Setujui Penyaluran ke ${card.initials}?`}
        position="bottom"
      >
        <div className="space-y-3">
          <div className="flex justify-center">
            <HeartLock3D size={88} />
          </div>
          <p className="text-xs text-[#55695E] leading-relaxed">
            Kontak terbatas posko/kurir mitra akan dibuka. Data pribadi penerima tetap terlindungi.
          </p>
          <div className="rounded-xl bg-[#F4F9F6] border border-[#DCEADF] p-3">
            <p className="text-xs font-extrabold text-[#16221B]">
              {card.hibahCode} ↔ {card.code}
            </p>
            <p className="text-[11px] text-[#5B6E63] mt-0.5">
              {card.itemName} • {card.district}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setDeliveryMethod('METODE_1')}
              className={`py-2 px-2 rounded-xl border text-[11px] font-bold cursor-pointer ${
                deliveryMethod === 'METODE_1'
                  ? 'bg-[#EAF6EF] border-[#147A42] text-[#147A42]'
                  : 'bg-white border-[#DCE3DF] text-[#45584D]'
              }`}
            >
              Metode 1 (Kirim Sendiri)
            </button>
            <button
              type="button"
              onClick={() => setDeliveryMethod('METODE_2')}
              className={`py-2 px-2 rounded-xl border text-[11px] font-bold cursor-pointer ${
                deliveryMethod === 'METODE_2'
                  ? 'bg-[#EAF6EF] border-[#147A42] text-[#147A42]'
                  : 'bg-white border-[#DCE3DF] text-[#45584D]'
              }`}
            >
              Metode 2 (ASA KITA)
            </button>
          </div>
          {err && <ErrorAlert title="Gagal Menyetujui" message={err} />}
          <div className="space-y-2 pt-1">
            <button
              type="button"
              disabled={submitting}
              onClick={async () => {
                setErr(null);
                setSubmitting(true);
                try {
                  await onApprove(deliveryMethod);
                  setConfirmModal(false);
                  onCloseConfirmModal?.();
                } catch (e) {
                  setErr(e instanceof ApiError ? e.message : 'Gagal menyetujui matching.');
                } finally {
                  setSubmitting(false);
                }
              }}
              className="w-full py-3 rounded-xl bg-[#147A42] disabled:opacity-60 text-white font-bold text-sm cursor-pointer"
            >
              {submitting ? 'Memproses...' : 'Ya, Setujui & Buka Kontak'}
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmModal(false);
                onCloseConfirmModal?.();
              }}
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

export const DonorRejectScreen: React.FC<{
  card: DonorNeedCard;
  forceEmptyError?: boolean;
  forceDoneModal?: boolean;
  onClearFlags?: () => void;
  onBack: () => void;
  onConfirmReject?: (
    reasonCode:
      | 'BARANG_TIDAK_TERSEDIA'
      | 'JARAK_TERLALU_JAUH'
      | 'WAKTU_TIDAK_SESUAI'
      | 'ONGKIR_ATAU_PENGIRIMAN'
      | 'LAINNYA',
    note: string
  ) => Promise<void> | void;
  onGoMatching: () => void;
}> = ({
  card,
  forceEmptyError = false,
  forceDoneModal = false,
  onClearFlags,
  onBack,
  onConfirmReject,
  onGoMatching,
}) => {
  const [reason, setReason] = useState<string>(forceEmptyError ? '' : 'Jarak terlalu jauh');
  const [note, setNote] = useState('Jadwal relawan tidak memungkinkan hari ini.');
  const [err, setErr] = useState(forceEmptyError);
  const [apiErr, setApiErr] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [doneModal, setDoneModal] = useState(forceDoneModal);

  useEffect(() => {
    setErr(forceEmptyError);
    if (forceEmptyError) setReason('');
  }, [forceEmptyError]);

  useEffect(() => {
    setDoneModal(forceDoneModal);
  }, [forceDoneModal]);

  const reasons = ['Jarak terlalu jauh', 'Stok habis', 'Tidak sesuai'];

  const mapReasonCode = (
    r: string
  ):
    | 'BARANG_TIDAK_TERSEDIA'
    | 'JARAK_TERLALU_JAUH'
    | 'WAKTU_TIDAK_SESUAI'
    | 'ONGKIR_ATAU_PENGIRIMAN'
    | 'LAINNYA' => {
    if (r === 'Jarak terlalu jauh') return 'JARAK_TERLALU_JAUH';
    if (r === 'Stok habis') return 'BARANG_TIDAK_TERSEDIA';
    return 'LAINNYA';
  };

  const handleSubmit = async () => {
    if (!reason) {
      setErr(true);
      return;
    }
    setErr(false);
    setApiErr(null);
    if (!onConfirmReject) {
      setDoneModal(true);
      return;
    }
    setSubmitting(true);
    try {
      await onConfirmReject(mapReasonCode(reason), note);
      setDoneModal(true);
    } catch (e) {
      setApiErr(e instanceof ApiError ? e.message : 'Gagal mengirim penolakan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 bg-[#F7F9F8] flex flex-col relative">
      <TopHeader title="Alasan Penolakan" onBack={onBack} />

      <div className="flex-1 p-4 space-y-3 overflow-y-auto">
        <div className="rounded-2xl bg-[#FFF7ED] border border-[#FED7AA] p-3.5">
          <p className="text-xs font-extrabold text-[#B45309]">BR-06 • Hindari bias penolakan</p>
          <p className="text-[11px] text-[#7C2D12] mt-0.5 leading-relaxed">
            ≥ 2× penolakan tanpa alasan valid akan ditinjau kurator. Hak penerima tetap dijaga.
          </p>
        </div>

        <div>
          <h2 className="text-[17px] font-extrabold text-[#16221B]">Bantu kami memahami.</h2>
          <p className="text-[11px] text-[#5B6E63] mt-0.5">
            {card.hibahCode} ↔ {card.code} • Alasan wajib diisi, tidak dipublikasikan.
          </p>
        </div>

        {err && (
          <ErrorAlert
            title="Pilih alasan terlebih dahulu"
            message="Penolakan belum dikirim."
          />
        )}

        <div className="space-y-2">
          {reasons.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => {
                setReason(r);
                setErr(false);
                onClearFlags?.();
              }}
              className={`w-full p-3.5 rounded-xl border text-left text-xs font-bold flex items-center gap-2.5 cursor-pointer ${
                reason === r
                  ? 'bg-[#EAF6EF] border-[#147A42] text-[#0E5D32]'
                  : 'bg-white border-[#E5EBE7] text-[#283B30]'
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                  reason === r ? 'border-[#147A42] bg-[#147A42]' : 'border-[#BACAC0]'
                }`}
              >
                {reason === r && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
              </span>
              <span>{r}</span>
            </button>
          ))}
        </div>

        <div>
          <label className="block text-[11px] font-bold text-[#2B3D32] mb-1">
            Catatan untuk kurator
          </label>
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full p-3 rounded-xl bg-white border border-[#DCE3DF] text-xs font-medium focus:outline-none focus:border-[#147A42]"
          />
        </div>
        {apiErr && <ErrorAlert title="Gagal Menolak" message={apiErr} />}
      </div>

      <div className="p-4 space-y-2 bg-white border-t border-[#E5EBE7]">
        <button
          type="button"
          disabled={submitting}
          onClick={handleSubmit}
          className={`w-full py-3 rounded-xl font-bold text-sm text-white cursor-pointer disabled:opacity-60 ${
            err ? 'bg-[#DC2626]' : 'bg-[#147A42]'
          }`}
        >
          {submitting
            ? 'Mengirim...'
            : err
            ? 'Pilih Alasan & Perbaiki'
            : 'Kirim Alasan Penolakan'}
        </button>
        <button
          type="button"
          onClick={onBack}
          className="w-full py-3 rounded-xl border border-[#DCE3DF] text-[#45584D] font-bold text-sm cursor-pointer"
        >
          Kembali ke Tinjauan
        </button>
      </div>

      {/* 4D-6-Done Modal */}
      <ModalSheet
        open={doneModal}
        onClose={() => {
          setDoneModal(false);
          onClearFlags?.();
        }}
        title="Alasan Sudah Diterima"
      >
        <div className="flex flex-col items-center text-center space-y-3">
          <CheckBadge3D size={84} />
          <div className="w-full rounded-xl bg-[#F4F9F6] border border-[#DCEADF] p-3 text-left">
            <p className="text-xs font-extrabold text-[#147A42]">Diteruskan ke Antrean Admin</p>
            <p className="text-[11px] text-[#355A45] mt-0.5">
              Alasan: {reason || 'Jarak terlalu jauh'}
            </p>
          </div>
          <p className="text-xs text-[#55695E] leading-relaxed">
            Kurator menyiapkan pencocokan ulang. ≥ 2× penolakan tanpa alasan valid akan ditinjau
            sesuai BR-06.
          </p>
          <button
            type="button"
            onClick={() => {
              setDoneModal(false);
              onClearFlags?.();
              onGoMatching();
            }}
            className="w-full py-3 rounded-xl bg-[#147A42] text-white font-bold text-sm cursor-pointer"
          >
            Kembali ke Matching
          </button>
        </div>
      </ModalSheet>
    </div>
  );
};

/**
 * Setelah Donatur menyetujui matching. Layar mengikuti status pengiriman dari BE:
 *   M1 MENUNGGU_RINCIAN → Donatur isi cara kirim
 *   MENUNGGU_PERSETUJUAN_ONGKIR → tunggu CP
 *   M1 SIAP_DIKIRIM → unggah foto bukti kirim
 *   M2 → ASA KITA yang mengatur kurir; Donatur cukup menyiapkan barang
 */
export const DonorContactProofScreen: React.FC<{
  card?: DonorNeedCard;
  forcePhotoModal?: boolean;
  onClosePhotoModal?: () => void;
  onBack: () => void;
  onPickPhoto: (file?: File | null) => void;
}> = ({ card, onBack, onPickPhoto }) => {
  const [shipment, setShipment] = useState<ShipmentViewDto | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<'ANTAR_SENDIRI' | 'KURIR_PIHAK_KETIGA'>('ANTAR_SENDIRI');
  const [courierName, setCourierName] = useState('');
  const [trackingNo, setTrackingNo] = useState('');
  const [feeToOrg, setFeeToOrg] = useState(false);
  const [feeAmount, setFeeAmount] = useState('');
  const [feeBreakdown, setFeeBreakdown] = useState('');
  const [paymentMode, setPaymentMode] = useState<'BAYAR_DI_TUJUAN' | 'DIBAYAR_ORG_SAAT_PESAN'>('BAYAR_DI_TUJUAN');
  const [eta, setEta] = useState('');

  const load = async (id: string) => {
    try {
      setShipment(await asakitaApi.getShipment(id));
      setErr(null);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Gagal memuat pengiriman.');
    }
  };

  useEffect(() => {
    if (card?.shipmentId) void load(card.shipmentId);
    else setShipment(null);
  }, [card?.shipmentId]);

  const saveMethod1 = async () => {
    if (!shipment) return;
    setErr(null);
    setBusy(true);
    try {
      const third = mode === 'KURIR_PIHAK_KETIGA';
      await asakitaApi.setMethod1Details(shipment.id, {
        mode,
        courierName: third ? courierName.trim() : undefined,
        trackingNo: third && trackingNo.trim() ? trackingNo.trim() : undefined,
        feeToOrg: third ? feeToOrg : undefined,
        feeAmount: third && feeToOrg ? Number(feeAmount) : undefined,
        feeBreakdown: third && feeToOrg ? feeBreakdown.trim() : undefined,
        paymentMode: third && feeToOrg ? paymentMode : undefined,
        eta: new Date(eta).toISOString(),
      });
      await load(shipment.id);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Gagal menyimpan rincian.');
    } finally {
      setBusy(false);
    }
  };

  const third = mode === 'KURIR_PIHAK_KETIGA';
  const m1Valid =
    !!eta &&
    (!third ||
      (courierName.trim().length >= 2 &&
        (!feeToOrg || (Number(feeAmount) > 0 && feeBreakdown.trim().length >= 10))));
  const canDispatch = shipment?.method === 'METODE_1' && shipment.status === 'SIAP_DIKIRIM';
  const inputCls = 'w-full px-3 py-2 rounded-xl border border-[#DCE3DF] bg-white text-xs';

  return (
    <div className="flex-1 bg-[#F7F9F8] flex flex-col relative">
      <TopHeader title="Pengiriman Hibah" onBack={onBack} />

      <div className="flex-1 p-4 space-y-3 overflow-y-auto">
        {!card?.shipmentId && (
          <div className="bg-white rounded-2xl p-4 border border-[#E5EBE7] text-xs text-[#5B6E63]">
            Pengiriman belum dibuat. Setujui matching terlebih dahulu.
          </div>
        )}
        {err && <ErrorAlert title="Gagal" message={err} />}
        <ProofReuploadCard shipmentId={shipment?.id} shipment={shipment} onReplaced={() => shipment && void load(shipment.id)} />

        {shipment && (
          <div className="bg-[#EEF8F2] rounded-2xl p-4 border border-[#CFE3D6] space-y-1">
            <p className="text-[10.5px] font-bold text-[#147A42]">STATUS: {shipment.displayLabel}</p>
            <p className="text-sm font-extrabold text-[#16221B]">
              {shipment.item.name} · {shipment.item.qtyAllocated} {shipment.item.unit}
            </p>
            <p className="text-[11.5px] text-[#355A45]">
              Ke: {shipment.recipient?.organizationName ?? shipment.recipient?.category} ·{' '}
              {shipment.recipient?.districtName}
            </p>
            {shipment.recipient?.deliveryAddress && (
              <p className="text-[11.5px] text-[#355A45]">Alamat: {shipment.recipient.deliveryAddress}</p>
            )}
            <p className="text-[11px] text-[#5B6E63]">
              {shipment.method === 'METODE_1'
                ? 'Metode 1 — Anda mengirim sendiri ke organisasi.'
                : 'Metode 2 — ASA KITA mengatur kurir. Alamat penerima tidak ditampilkan kepada Anda.'}
            </p>
          </div>
        )}

        {shipment?.method === 'METODE_1' && shipment.status === 'MENUNGGU_RINCIAN' && (
          <div className="bg-white rounded-2xl p-3.5 border border-[#CFE3D6] space-y-2.5">
            <p className="text-xs font-extrabold text-[#16221B]">Langkah 1 — Bagaimana Anda mengirim?</p>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ['ANTAR_SENDIRI', 'Antar sendiri'],
                  ['KURIR_PIHAK_KETIGA', 'Pakai kurir'],
                ] as const
              ).map(([v, l]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setMode(v)}
                  className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                    mode === v ? 'bg-[#147A42] text-white border-[#147A42]' : 'bg-white border-[#DCE3DF]'
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
            {third && (
              <>
                <input className={inputCls} placeholder="Nama kurir (mis. GoSend)" value={courierName} onChange={(e) => setCourierName(e.target.value)} />
                <input className={inputCls} placeholder="No. resi (opsional)" value={trackingNo} onChange={(e) => setTrackingNo(e.target.value)} />
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={feeToOrg} onChange={(e) => setFeeToOrg(e.target.checked)} />
                  Ongkir dibebankan ke organisasi penerima
                </label>
                {feeToOrg ? (
                  <>
                    <input className={inputCls} type="number" min={1} placeholder="Ongkir (Rp)" value={feeAmount} onChange={(e) => setFeeAmount(e.target.value)} />
                    <input className={inputCls} placeholder="Rincian biaya (min. 10 huruf)" value={feeBreakdown} onChange={(e) => setFeeBreakdown(e.target.value)} />
                    <select className={inputCls} value={paymentMode} onChange={(e) => setPaymentMode(e.target.value as typeof paymentMode)}>
                      <option value="BAYAR_DI_TUJUAN">Dibayar saat barang tiba</option>
                      <option value="DIBAYAR_ORG_SAAT_PESAN">Dibayar organisasi saat pesan</option>
                    </select>
                    <p className="text-[10.5px] text-[#B45309]">CP organisasi harus menyetujui ongkir ini sebelum Anda mengirim.</p>
                  </>
                ) : (
                  <p className="text-[10.5px] text-[#5B6E63]">Anda menyatakan ongkir Rp0 untuk organisasi.</p>
                )}
              </>
            )}
            <label className="block text-[11px] font-bold">
              Perkiraan tiba
              <input className={`${inputCls} mt-1`} type="datetime-local" value={eta} onChange={(e) => setEta(e.target.value)} />
            </label>
            <button
              type="button"
              disabled={!m1Valid || busy}
              onClick={() => void saveMethod1()}
              className="w-full py-2.5 rounded-xl bg-[#147A42] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              Simpan rincian kirim
            </button>
          </div>
        )}

        {shipment && ['MENUNGGU_PERSETUJUAN_ONGKIR', 'MENUNGGU_PERSETUJUAN_ULANG'].includes(shipment.status) && (
          <div className="bg-[#FFFBEB] rounded-2xl p-3.5 border border-[#FDE68A] text-xs text-[#78350F]">
            Menunggu CP organisasi menyetujui ongkir. Anda akan diberi tahu; jangan kirim barang dulu.
          </div>
        )}

        {shipment?.method === 'METODE_2' && !['DIKIRIM', 'DITERIMA', 'SELESAI'].includes(shipment.status) && (
          <div className="bg-white rounded-2xl p-3.5 border border-[#E5EBE7] text-xs text-[#3B4F43] space-y-1">
            <p className="font-extrabold text-[#16221B]">Tidak ada yang perlu Anda isi</p>
            <p>ASA KITA akan memesan kurir. Siapkan barang di lokasi jemput{shipment.pickupSchedule ? ` pada ${new Date(shipment.pickupSchedule).toLocaleString('id-ID')}` : ''}.</p>
          </div>
        )}

        {canDispatch && (
          <div className="bg-white rounded-2xl p-3.5 border border-[#CFE3D6] space-y-2">
            <p className="text-xs font-extrabold text-[#16221B]">Langkah 2 — Kirim & unggah bukti</p>
            <p className="text-[11px] text-[#5B6E63]">Foto paket saja, tanpa wajah. JPG/PNG maks. 5 MB.</p>
            <label className="w-full py-3 rounded-xl bg-[#147A42] text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer">
              <ImageIcon className="w-4 h-4" />
              <span>Pilih foto bukti kirim</span>
              <input
                type="file"
                accept="image/jpeg,image/png"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  if (file) onPickPhoto(file);
                }}
              />
            </label>
          </div>
        )}

        {shipment && ['DIKIRIM', 'DITERIMA', 'SELESAI'].includes(shipment.status) && (
          <div className="bg-[#EEF8F2] rounded-2xl p-3.5 border border-[#CFE3D6] text-xs text-[#147A42] font-bold">
            {shipment.status === 'DIKIRIM'
              ? 'Barang sudah dikirim. Menunggu organisasi mengonfirmasi penerimaan.'
              : shipment.status === 'DITERIMA'
              ? 'Organisasi sudah menerima. Admin sedang menyelesaikan transaksi.'
              : 'Selesai. Terima kasih atas kebaikan Anda!'}
          </div>
        )}
      </div>
    </div>
  );
};

export const DonorPhotoPreviewScreen: React.FC<{
  photoFile?: File | null;
  onBack: () => void;
  onRetake: () => void;
  onSubmit: () => Promise<void> | void;
}> = ({ photoFile, onBack, onRetake, onSubmit }) => {
  const [noFaceAgreed, setNoFaceAgreed] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleUpload = async () => {
    setErr(null);
    setSubmitting(true);
    try {
      await onSubmit();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Gagal mengunggah bukti kirim.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 bg-[#F7F9F8] flex flex-col">
      <TopHeader title="Pratinjau Bukti" onBack={onBack} />

      <div className="flex-1 p-4 space-y-3 overflow-y-auto">
        <h2 className="text-[17px] font-extrabold text-[#16221B]">Jaga amanah, jaga privasi.</h2>

        <div className="bg-white rounded-2xl p-2.5 border border-[#CFE3D6] space-y-1.5">
          <ParcelPhotoIllustration />
          <p className="text-[10.5px] font-bold text-[#6E8075] px-1">
            {photoFile ? `FILE: ${photoFile.name}` : 'CONTOH FOTO • Paket saja, tanpa wajah'}
          </p>
        </div>

        <div className="bg-[#EEF8F2] rounded-2xl p-3.5 border border-[#CFE3D6]">
          <p className="text-xs font-extrabold text-[#147A42]">✓ Bukti kirim siap diunggah</p>
          <p className="text-[11px] text-[#355A45] mt-0.5">
            {photoFile
              ? `${Math.max(1, Math.round(photoFile.size / 1024))} KB • Signed URL terenkripsi`
              : 'PNG/JPG • Signed URL terenkripsi'}
          </p>
        </div>

        {err && <ErrorAlert title="Gagal Mengirim Bukti" message={err} />}

        <label className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-white border border-[#E5EBE7] cursor-pointer">
          <input
            type="checkbox"
            checked={noFaceAgreed}
            onChange={(e) => setNoFaceAgreed(e.target.checked)}
            className="mt-0.5 accent-[#147A42] w-4 h-4"
          />
          <div>
            <p className="text-xs font-bold text-[#16221B]">
              Foto tidak memuat wajah / data pribadi
            </p>
            <p className="text-[10.5px] text-[#5B6E63] mt-0.5">
              Foto hanya dapat dilihat pihak terkait dan kurator.
            </p>
          </div>
        </label>
      </div>

      <div className="p-4 space-y-2 bg-white border-t border-[#E5EBE7]">
        <button
          type="button"
          disabled={!noFaceAgreed || submitting}
          onClick={handleUpload}
          className="w-full py-3 rounded-xl bg-[#147A42] disabled:opacity-50 text-white font-bold text-sm cursor-pointer"
        >
          {submitting ? 'Mengunggah & Menandai Dikirim...' : 'Unggah & Tandai Dikirim'}
        </button>
        <button
          type="button"
          onClick={onRetake}
          className="w-full py-3 rounded-xl border border-[#DCE3DF] text-[#147A42] font-bold text-sm cursor-pointer"
        >
          Ambil Ulang Foto
        </button>
      </div>
    </div>
  );
};

export const DonorSentScreen: React.FC<{
  card: DonorNeedCard;
  onNavigate: (s: ScreenId) => void;
}> = ({ card, onNavigate }) => {
  const steps = ['Diajukan', 'Verifikasi', 'Dikirim', 'Selesai'];

  return (
    <div className="flex-1 bg-[#F7F9F8] flex flex-col justify-between">
      <div className="asakita-gradient text-white rounded-b-[28px] pb-6 pt-1 px-3 text-center shadow-sm">
        <TopHeader title="Beranda" light onBack={() => onNavigate('donor-home')} />
        <div className="flex flex-col items-center mt-1">
          <GroceryBag3D size={84} />
          <h2 className="text-xl font-extrabold mt-1.5">Dikirim!</h2>
          <p className="text-[11px] text-white/85 mt-0.5">{card.hibahCode} • Hari ini, 14:22</p>

          <div className="grid grid-cols-4 gap-1.5 w-full mt-4 px-1">
            {steps.map((st, idx) => (
              <div
                key={st}
                className={`py-1 rounded-full text-[10px] font-bold flex items-center justify-center gap-1 ${
                  idx <= 2 ? 'bg-white text-[#147A42]' : 'bg-black/15 text-white/80'
                }`}
              >
                {idx <= 2 && <Check className="w-3 h-3" />}
                <span>{st}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="p-4 space-y-3 my-auto">
        <div className="bg-white rounded-2xl p-3.5 border border-[#E5EBE7] asakita-card-shadow">
          <p className="text-xs font-extrabold text-[#16221B]">
            Menunggu Konfirmasi {card.initials}
          </p>
          <p className="text-[11.5px] text-[#55695E] mt-1">
            Bukti kirim tersimpan ✓<br />
            Penerima mendapat notifikasi otomatis.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-2.5 border border-[#E5EBE7] space-y-1">
          <ParcelPhotoIllustration />
          <p className="text-[10px] font-bold text-[#6E8075]">
            CONTOH BUKTI KIRIM • Tanpa wajah
          </p>
        </div>
      </div>

      <div className="p-4 space-y-2 bg-white border-t border-[#E5EBE7]">
        <button
          type="button"
          onClick={() => onNavigate('donor-matching')}
          className="w-full py-3 rounded-xl bg-[#147A42] text-white font-bold text-sm cursor-pointer"
        >
          Lihat Status Penyaluran
        </button>
        <button
          type="button"
          onClick={() => onNavigate('donor-done')}
          className="w-full py-3 rounded-xl border border-[#DCE3DF] text-[#147A42] font-bold text-sm cursor-pointer"
        >
          Contoh: penerima sudah konfirmasi
        </button>
      </div>
    </div>
  );
};

export const DonorDoneScreen: React.FC<{
  card: DonorNeedCard;
  onBackHome: () => void;
}> = ({ card, onBackHome }) => {
  const steps = ['Diajukan', 'Verifikasi', 'Dikirim', 'Selesai'];

  return (
    <div className="flex-1 bg-[#F7F9F8] flex flex-col justify-between">
      <div className="asakita-gradient text-white rounded-b-[28px] pb-6 pt-1 px-3 text-center shadow-sm">
        <TopHeader title="Beranda" light onBack={onBackHome} />
        <div className="flex flex-col items-center mt-1">
          <CheckBadge3D size={84} />
          <h2 className="text-xl font-extrabold mt-1.5">Selesai!</h2>
          <p className="text-[11px] text-white/85 mt-0.5">
            {card.hibahCode} • Bukti dua sisi sah
          </p>

          <div className="grid grid-cols-4 gap-1.5 w-full mt-4 px-1">
            {steps.map((st) => (
              <div
                key={st}
                className="py-1 rounded-full bg-white text-[#147A42] text-[10px] font-bold flex items-center justify-center gap-1"
              >
                <Check className="w-3 h-3" />
                <span>{st}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="p-4 space-y-3 overflow-y-auto">
        <ProofReuploadCard shipmentId={card.shipmentId} />
        <div className="grid grid-cols-2 gap-2.5">
          <div className="bg-white rounded-2xl p-2 border border-[#E5EBE7]">
            <img
              src="/assets/parcel-photo.png"
              alt="Bukti Kirim"
              className="w-full h-20 object-cover rounded-xl"
            />
            <p className="text-xs font-extrabold text-[#147A42] mt-2">Kirim ✓</p>
            <p className="text-[10px] text-[#6E8075]">Contoh • tanpa wajah</p>
          </div>
          <div className="bg-white rounded-2xl p-2 border border-[#E5EBE7]">
            <img
              src="/assets/parcel-photo.png"
              alt="Bukti Terima"
              className="w-full h-20 object-cover rounded-xl"
            />
            <p className="text-xs font-extrabold text-[#147A42] mt-2">Terima ✓</p>
            <p className="text-[10px] text-[#6E8075]">Contoh • tanpa wajah</p>
          </div>
        </div>

        <div className="bg-[#EEF8F2] rounded-2xl p-3.5 border border-[#CFE3D6]">
          <p className="text-xs font-extrabold text-[#147A42]">Doa dari Ibu R.M.</p>
          <p className="text-xs text-[#234130] mt-1 leading-relaxed italic">
            “{card.prayer ?? 'Semoga Allah membalas kebaikan dan melapangkan rezeki Anda. Terima kasih.'}”
          </p>
        </div>

        <p className="text-center text-[11px] font-bold text-[#4E6156]">
          Beras 5 kg ✓ • Minyak 2 L ✓ • Susu ✓
        </p>
      </div>

      <div className="p-4 bg-white border-t border-[#E5EBE7]">
        <button
          type="button"
          onClick={onBackHome}
          className="w-full py-3.5 rounded-xl bg-[#147A42] text-white font-bold text-sm cursor-pointer"
        >
          Kembali ke Beranda
        </button>
      </div>
    </div>
  );
};

export const DonorProfileScreen: React.FC<{
  user: UserProfile;
  onToggleAnonymous: (v: boolean) => void;
  onNavigate: (s: ScreenId) => void;
  onLogout?: () => void;
  onQuickGift: () => void;
}> = ({ user, onToggleAnonymous, onNavigate, onLogout, onQuickGift }) => {
  const [hidePublic, setHidePublic] = useState(true);
  const [notifOn, setNotifOn] = useState(true);

  return (
    <div className="flex-1 bg-[#F7F9F8] flex flex-col">
      <TopHeader title="Profil Donatur" onBack={() => onNavigate('donor-home')} />

      <div className="flex-1 p-4 space-y-3 overflow-y-auto no-scrollbar">
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-[#147A42] text-white font-extrabold text-base flex items-center justify-center">
            {user.initials}
          </div>
          <div>
            <h2 className="text-base font-extrabold text-[#16221B]">{user.fullName}</h2>
            <p className="text-xs font-bold text-[#147A42]">
              {user.anonymousDonorMode ? '(Hamba Allah)' : user.fullName}
            </p>
          </div>
        </div>
        <p className="text-[11px] text-[#5B6E63]">
          Identitas Anda hanya untuk verifikasi Admin.
        </p>

        {/* Bento 2x2 */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="bg-[#EDF8F1] rounded-2xl p-3 border border-[#D5ECDD]">
            <div className="flex items-center justify-between">
              <p className="text-xl font-extrabold text-[#147A42]">3</p>
              <GroceryBag3D size={34} />
            </div>
            <p className="text-[11px] font-semibold text-[#4B5D53] mt-1">Tersalur</p>
          </div>
          <div className="bg-[#EFF6FF] rounded-2xl p-3 border border-[#D7E6FD]">
            <div className="flex items-center justify-between">
              <p className="text-xl font-extrabold text-[#1D4ED8]">100%</p>
              <CheckBadge3D size={34} />
            </div>
            <p className="text-[11px] font-semibold text-[#4B5D53] mt-1">Sah</p>
          </div>
          <div className="bg-white rounded-2xl p-3 border border-[#E5EBE7]">
            <div className="flex items-center justify-between">
              <p className="text-xl font-extrabold text-[#16221B]">0</p>
              <HeartLock3D size={34} />
            </div>
            <p className="text-[11px] font-semibold text-[#4B5D53] mt-1">Leaderboard</p>
          </div>
          <div className="bg-white rounded-2xl p-3 border border-[#E5EBE7]">
            <div className="flex items-center justify-between">
              <p className="text-xl font-extrabold text-[#147A42]">
                {user.anonymousDonorMode ? 'ON' : 'OFF'}
              </p>
              <HeartLock3D size={34} />
            </div>
            <p className="text-[11px] font-semibold text-[#4B5D53] mt-1">Anonim</p>
          </div>
        </div>

        {/* Toggles */}
        <div className="bg-white rounded-2xl border border-[#E5EBE7] divide-y divide-[#EFF3F0]">
          <div className="p-3.5 flex items-center justify-between">
            <span className="text-xs font-bold text-[#16221B]">Mode Anonim • Hamba Allah</span>
            <ToggleSwitch
              checked={user.anonymousDonorMode}
              onChange={onToggleAnonymous}
              label="Mode Anonim Hamba Allah"
            />
          </div>
          <div className="p-3.5 flex items-center justify-between">
            <span className="text-xs font-bold text-[#16221B]">Sembunyikan riwayat publik</span>
            <ToggleSwitch
              checked={hidePublic}
              onChange={setHidePublic}
              label="Sembunyikan riwayat publik"
            />
          </div>
          <div className="p-3.5 flex items-center justify-between">
            <span className="text-xs font-bold text-[#16221B]">Notifikasi penyaluran</span>
            <ToggleSwitch
              checked={notifOn}
              onChange={setNotifOn}
              label="Notifikasi penyaluran"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('public-dashboard')}
          className="w-full py-3 rounded-xl bg-white border border-[#CFE3D6] text-[#147A42] font-bold text-xs cursor-pointer"
        >
          Dasbor Publik
        </button>

        <HelpCenterCard role="donatur" />

        <button
          type="button"
          onClick={() => onNavigate('donor-pdp')}
          className="w-full py-2.5 text-center text-xs font-bold text-[#147A42] cursor-pointer"
        >
          Privasi &amp; Persetujuan Data
        </button>

        <button
          type="button"
          onClick={() => (onLogout ? onLogout() : onNavigate('login'))}
          className="w-full py-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] font-bold text-xs cursor-pointer"
        >
          Keluar
        </button>
      </div>

      <DonorBottomNav
        active="profile"
        onNavigate={onNavigate}
        onQuickGift={onQuickGift}
      />
    </div>
  );
};

export const DonorPdpScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <div className="flex-1 bg-white flex flex-col justify-between">
    <TopHeader title="Privasi Donatur" onBack={onBack} />

    <div className="flex-1 p-5 space-y-3.5 overflow-y-auto">
      <HeartLock3D size={108} />
      <h2 className="text-xl font-extrabold text-[#16221B]">Ikhlas, dengan kendali.</h2>

      <div className="rounded-2xl bg-[#EEF8F2] border border-[#CFE3D6] p-3.5">
        <p className="text-xs font-extrabold text-[#147A42]">☑ Consent UU PDP aktif</p>
        <p className="text-[11px] text-[#355A45] mt-0.5">Disetujui 7 Des 2026 • 10:05 WIB</p>
      </div>

      <div className="rounded-2xl bg-[#F7F9F8] border border-[#E5EBE7] p-3.5">
        <p className="text-xs font-extrabold text-[#16221B]">Hamba Allah</p>
        <p className="text-[11px] text-[#5B6E63] mt-0.5">
          Nama anonim opsional. Bukan peringkat atau leaderboard.
        </p>
      </div>

      <div className="rounded-2xl bg-[#F7F9F8] border border-[#E5EBE7] p-3.5">
        <p className="text-xs font-extrabold text-[#16221B]">Signed URL &amp; audit log</p>
        <p className="text-[11px] text-[#5B6E63] mt-0.5">
          Berkas hanya diakses kurator, berbatas waktu dan tercatat permanen.
        </p>
      </div>

      <div className="rounded-xl bg-[#F2F5F3] p-3 text-[11px] text-[#4E6156] space-y-0.5">
        <p className="font-bold text-[#16221B]">Akses terakhir: Verifikasi KYC</p>
        <p>Kurator N.A. • 10:12 WIB</p>
        <p>Token berakhir 10:17 WIB • Audit #LOG-901</p>
      </div>
    </div>

    <div className="p-4 border-t border-[#E5EBE7]">
      <button
        type="button"
        onClick={onBack}
        className="w-full py-3.5 rounded-xl bg-[#147A42] text-white font-bold text-sm cursor-pointer"
      >
        Kembali ke Profil
      </button>
    </div>
  </div>
);
