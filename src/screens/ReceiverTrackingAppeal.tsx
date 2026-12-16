import React, { useEffect, useState } from 'react';
import {
  Camera,
  Check,
  FileCheck2,
  MessageCircle,
  Phone,
  Star,
} from 'lucide-react';
import {
  CheckBadge3D,
  GroceryBag3D,
  ParcelPhotoIllustration,
  WarningTriangle3D,
} from '../components/Illustrations';
import { ErrorAlert, ModalSheet, RouteMapCard, TopHeader } from '../components/ui/Primitives';
import { asakitaApi, ShipmentViewDto } from '../api/asakitaApi';
import { ApiError } from '../api/client';
import { AidRequest, ScreenId } from '../types/asakita';

export const TrackScreen: React.FC<{
  request: AidRequest;
  onBack: () => void;
  onConfirmReceipt: () => void;
  onRefresh?: () => void;
}> = ({ request, onBack, onConfirmReceipt, onRefresh }) => {
  const [courierModal, setCourierModal] = useState(false);
  const [shipment, setShipment] = useState<ShipmentViewDto | null>(null);
  const [quoteActionMsg, setQuoteActionMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!request.activeShipmentId) {
      setShipment(null);
      return;
    }
    let active = true;
    asakitaApi
      .getShipment(request.activeShipmentId)
      .then((s) => {
        if (active) setShipment(s);
      })
      .catch(() => {
        // ignore fallback
      });
    return () => {
      active = false;
    };
  }, [request.activeShipmentId]);

  const handleQuoteDecision = async (approve: boolean) => {
    if (!shipment?.pendingQuote) return;
    setQuoteActionMsg(null);
    try {
      if (approve) {
        await asakitaApi.approveQuote(
          shipment.id,
          shipment.pendingQuote.id,
          shipment.pendingQuote.version
        );
        setQuoteActionMsg('Ongkir disetujui! Pengiriman siap diproses.');
      } else {
        await asakitaApi.rejectQuote(
          shipment.id,
          shipment.pendingQuote.id,
          'ONGKIR_TERLALU_MAHAL'
        );
        setQuoteActionMsg('Penawaran ongkir ditolak.');
      }
      const updated = await asakitaApi.getShipment(shipment.id);
      setShipment(updated);
      onRefresh?.();
    } catch (e) {
      setQuoteActionMsg(e instanceof ApiError ? e.message : 'Gagal memproses keputusan ongkir.');
    }
  };

  const steps = [
    { label: 'Diajukan', done: true },
    { label: 'Dikurasi', done: request.status !== 'diajukan' },
    { label: 'Disalurkan', done: request.status === 'dikirim' || request.status === 'selesai' },
    { label: 'Diterima', done: request.status === 'selesai' },
  ];

  const courier = request.courier ?? {
    name: 'Pak Budi',
    role: 'Relawan Mitra',
    rating: 4.9,
    vehicle: 'Kendaraan Motor',
    post: 'Masjid Al-Amanah',
    phone: '0812-3456-7890',
  };

  return (
    <div className="flex-1 bg-[#F7F9F8] flex flex-col relative">
      <div className="asakita-gradient text-white rounded-b-[28px] pb-5 pt-1 px-2 text-center shadow-sm">
        <TopHeader title="Status Penyaluran" light onBack={onBack} />
        <div className="flex flex-col items-center px-4 mt-1">
          <GroceryBag3D size={78} />
          <h2 className="text-xl font-extrabold mt-1">
            {request.status === 'selesai'
              ? 'Selesai!'
              : request.status === 'dikirim'
              ? 'Dikirim!'
              : 'Diajukan!'}
          </h2>
          <span className="mt-1 px-3 py-0.5 rounded-full bg-black/15 text-[10.5px] font-bold">
            {request.id} • {request.statusLabel}
          </span>
        </div>
      </div>

      <div className="flex-1 p-4 space-y-3 overflow-y-auto">
        <div className="bg-white rounded-2xl p-3.5 border border-[#E5EBE7] asakita-card-shadow">
          <p className="text-xs font-extrabold text-[#16221B] mb-3">Progres Penyaluran</p>
          <div className="grid grid-cols-4 gap-1 text-center">
            {steps.map((st, idx) => (
              <div key={st.label} className="flex flex-col items-center relative">
                {idx < steps.length - 1 && (
                  <span
                    className={`absolute top-3 left-1/2 w-full h-0.5 ${
                      steps[idx + 1].done ? 'bg-[#147A42]' : 'bg-[#DCE3DF]'
                    }`}
                  />
                )}
                <span
                  className={`relative z-10 w-6.5 h-6.5 rounded-full flex items-center justify-center text-[11px] font-bold ${
                    st.done
                      ? 'bg-[#147A42] text-white'
                      : 'bg-[#F0F4F1] text-[#7D8F84] border border-[#D4DFD8]'
                  }`}
                >
                  {st.done ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                </span>
                <span
                  className={`text-[10px] font-bold mt-1.5 ${
                    st.done ? 'text-[#147A42]' : 'text-[#7A8C82]'
                  }`}
                >
                  {st.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <RouteMapCard caption={`${courier.post} → ${request.district.split(',')[0]}`} />

        <div className="bg-white rounded-2xl p-3.5 border border-[#E5EBE7] asakita-card-shadow flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#EAF6EF] text-[#147A42] font-extrabold text-xs flex items-center justify-center">
              PB
            </div>
            <div>
              <p className="text-xs font-extrabold text-[#16221B]">
                {courier.name} • {courier.role}
              </p>
              <p className="text-[11px] text-[#5B6E63] mt-0.5">
                {courier.rating} ★ • {courier.vehicle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCourierModal(true)}
            aria-label="Hubungi Kurir"
            className="w-9 h-9 rounded-full bg-[#EAF6EF] text-[#147A42] flex items-center justify-center hover:bg-[#D7EEE0] cursor-pointer"
          >
            <Phone className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-white rounded-2xl p-3.5 border border-[#E5EBE7] asakita-card-shadow space-y-2">
          <p className="text-xs font-extrabold text-[#16221B]">Barang dalam Paket</p>
          <div className="flex flex-wrap gap-1.5">
            {request.items.map((item) => (
              <span
                key={item}
                className="px-2.5 py-1 rounded-full bg-[#F3F7F4] border border-[#DCE5DF] text-[11px] font-semibold text-[#234130]"
              >
                {item}
              </span>
            ))}
          </div>
          {shipment && (
            <p className="text-[11px] text-[#147A42] font-bold pt-1">
              Status Pengiriman: {shipment.displayLabel} • Donatur: {shipment.donor?.label ?? 'Donatur Anonim'}
            </p>
          )}
        </div>

        {shipment?.pendingQuote && (
          <div className="bg-[#FFFBEB] rounded-2xl p-3.5 border border-[#FDE68A] space-y-2">
            <p className="text-xs font-extrabold text-[#B45309]">
              Persetujuan Ongkir Diperlukan
            </p>
            <p className="text-[11px] text-[#78350F]">
              Kurir: {shipment.pendingQuote.courierService ?? 'Kurir'} • Biaya Rp
              {shipment.pendingQuote.amount.toLocaleString('id-ID')} ({shipment.pendingQuote.paymentMode})
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => void handleQuoteDecision(true)}
                className="py-2 rounded-xl bg-[#147A42] text-white text-xs font-bold cursor-pointer"
              >
                Setujui Ongkir
              </button>
              <button
                type="button"
                onClick={() => void handleQuoteDecision(false)}
                className="py-2 rounded-xl border border-[#DC2626] text-[#DC2626] text-xs font-bold cursor-pointer"
              >
                Tolak
              </button>
            </div>
          </div>
        )}
        {quoteActionMsg && (
          <div className="rounded-xl bg-[#EEF8F2] border border-[#CFE3D6] p-3 text-xs font-bold text-[#147A42]">
            {quoteActionMsg}
          </div>
        )}
      </div>

      <div className="p-4 bg-white border-t border-[#E5EBE7]">
        <button
          type="button"
          onClick={onConfirmReceipt}
          className="w-full py-3.5 rounded-xl bg-[#147A42] text-white font-bold text-sm shadow-sm cursor-pointer"
        >
          Konfirmasi Barang Diterima
        </button>
      </div>

      <ModalSheet
        open={courierModal}
        onClose={() => setCourierModal(false)}
        title="Hubungi Kurir"
        position="bottom"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-[#F7F9F8] border border-[#E5EBE7]">
            <div className="w-10 h-10 rounded-full bg-[#147A42] text-white font-extrabold text-xs flex items-center justify-center">
              PB
            </div>
            <div>
              <p className="text-xs font-extrabold text-[#16221B]">
                {courier.name} • {courier.role}
              </p>
              <p className="text-[11px] text-[#5B6E63] mt-0.5">
                Kurir &amp; Relawan Aktif • {courier.post}. Hanya menerima chat/telepon terkait
                pengantaran.
              </p>
            </div>
          </div>
          <div className="space-y-2">
            <a
              href={`https://wa.me/62${courier.phone.replace(/\D/g, '').slice(1)}`}
              target="_blank"
              rel="noreferrer"
              className="w-full py-3 rounded-xl bg-[#147A42] text-white font-bold text-sm flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp Relawan</span>
            </a>
            <button
              type="button"
              onClick={() => setCourierModal(false)}
              className="w-full py-3 rounded-xl border border-[#DCE3DF] text-[#147A42] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Phone className="w-4 h-4" />
              <span>Telepon ({courier.phone})</span>
            </button>
          </div>
        </div>
      </ModalSheet>
    </div>
  );
};

export const NeedsRevisionScreen: React.FC<{
  request: AidRequest;
  onBack: () => void;
  onAppeal: () => void;
  onReapply: () => void;
}> = ({ request, onBack, onAppeal, onReapply }) => (
  <div className="flex-1 bg-[#FBF8F6] flex flex-col justify-between">
    <div>
      <div className="asakita-orange-gradient text-white rounded-b-[28px] pb-6 pt-1 px-2 text-center shadow-sm">
        <TopHeader title="Riwayat Pengajuan" light onBack={onBack} />
        <div className="flex flex-col items-center mt-1.5">
          <WarningTriangle3D size={64} />
          <h2 className="text-xl font-extrabold mt-1.5">Perlu Perbaikan</h2>
          <span className="mt-1 px-3 py-0.5 rounded-full bg-black/15 text-[10.5px] font-bold">
            {request.id} • Perlu Aksi
          </span>
        </div>
      </div>

      <div className="p-4 space-y-3">
        <div className="bg-white rounded-2xl p-3.5 border border-[#F5D0B5] asakita-card-shadow">
          <p className="text-xs font-extrabold text-[#B84A09]">Alasan Kurator</p>
          <p className="text-xs text-[#4B3A30] mt-1 leading-relaxed">
            {request.curatorNote ??
              'Berkas keterangan tidak terbaca dengan jelas. Mohon unggah ulang dokumen yang lebih terang.'}
          </p>
        </div>

        <div className="bg-[#FFF7ED] rounded-2xl p-3.5 border border-[#FED7AA]">
          <p className="text-[11.5px] text-[#7C2D12] leading-relaxed">
            Pengajuan bukan akhir dari harapan. Anda berhak mendapat penjelasan dan mengajukan
            banding.
          </p>
        </div>
      </div>
    </div>

    <div className="p-4 space-y-2 bg-white border-t border-[#F0E4DC]">
      <button
        type="button"
        onClick={onAppeal}
        className="w-full py-3 rounded-xl border border-[#EA580C] text-[#C2410C] font-bold text-sm cursor-pointer"
      >
        Ajukan Banding
      </button>
      <button
        type="button"
        onClick={onReapply}
        className="w-full py-3 rounded-xl bg-[#147A42] text-white font-bold text-sm cursor-pointer"
      >
        Ajukan Ulang
      </button>
    </div>
  </div>
);

export const ConfirmReceiptScreen: React.FC<{
  request: AidRequest;
  forceValidationError?: boolean;
  onClearError?: () => void;
  onBack: () => void;
  onComplete: (rating: number, message: string, photoFile?: File | null) => Promise<void> | void;
}> = ({ request, forceValidationError = false, onClearError, onBack, onComplete }) => {
  const [hasPhoto, setHasPhoto] = useState(!forceValidationError);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [matchItems, setMatchItems] = useState(!forceValidationError);
  const [goodCondition, setGoodCondition] = useState(!forceValidationError);
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState(
    'Semoga berkah selalu, terima kasih banyak kepada para dermawan.'
  );
  const [showError, setShowError] = useState(forceValidationError);
  const [apiErr, setApiErr] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setShowError(forceValidationError);
    if (forceValidationError) {
      setHasPhoto(false);
      setMatchItems(false);
      setGoodCondition(false);
    }
  }, [forceValidationError]);

  const isValid = hasPhoto && matchItems && goodCondition;

  const handleConfirm = async () => {
    if (!isValid) {
      setShowError(true);
      return;
    }
    setShowError(false);
    setApiErr(null);
    onClearError?.();
    setSubmitting(true);
    try {
      await onComplete(rating, message, photoFile);
    } catch (err) {
      setApiErr(err instanceof ApiError ? err.message : 'Gagal mengirim konfirmasi penerimaan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 bg-[#F7F9F8] flex flex-col">
      <TopHeader title="Konfirmasi Terima" onBack={onBack} />

      <div className="flex-1 p-4 space-y-3.5 overflow-y-auto">
        <div>
          <h2 className="text-[17px] font-extrabold text-[#16221B]">Sudah sampai dengan baik?</h2>
          <p className="text-[11px] text-[#5B6E63] mt-0.5">
            {request.id} • {request.subtitle}
          </p>
        </div>

        {hasPhoto ? (
          <div className="bg-white rounded-2xl p-2.5 border border-[#CFE3D6] space-y-1.5">
            <ParcelPhotoIllustration />
            <div className="flex items-center justify-between px-1 gap-2">
              <span className="text-[10.5px] font-bold text-[#147A42]">
                {photoFile ? `FOTO: ${photoFile.name} ✓` : 'FOTO BUKTI SERAH TERIMA ✓'}
              </span>
              <div className="flex items-center gap-2">
                <label className="text-[10.5px] font-bold text-[#147A42] hover:underline cursor-pointer">
                  <span>Pilih File</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0] ?? null;
                      if (f) {
                        setPhotoFile(f);
                        setHasPhoto(true);
                      }
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setHasPhoto(false);
                    setPhotoFile(null);
                  }}
                  className="text-[10.5px] font-bold text-[#6E8075] hover:text-[#DC2626] cursor-pointer"
                >
                  Hapus
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {showError && (
              <ErrorAlert
                title="Foto barang wajib diunggah"
                message="Unggah bukti foto serah terima sebelum menyelesaikan."
              />
            )}
            <button
              type="button"
              onClick={() => {
                setHasPhoto(true);
                setShowError(false);
              }}
              className="w-full py-5 rounded-2xl border border-dashed border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C] flex flex-col items-center justify-center gap-1.5 cursor-pointer"
            >
              <Camera className="w-5 h-5" />
              <span className="text-xs font-extrabold">Unggah Foto Barang</span>
            </button>
          </div>
        )}

        <div className="space-y-2">
          <label
            className={`flex items-center gap-2.5 p-3 rounded-xl border bg-white cursor-pointer ${
              showError && !matchItems ? 'border-[#EF4444]' : 'border-[#E5EBE7]'
            }`}
          >
            <input
              type="checkbox"
              checked={matchItems}
              onChange={(e) => setMatchItems(e.target.checked)}
              className="accent-[#147A42] w-4 h-4"
            />
            <span className="text-xs font-bold text-[#16221B]">Barang sesuai daftar</span>
          </label>

          <label
            className={`flex items-center gap-2.5 p-3 rounded-xl border bg-white cursor-pointer ${
              showError && !goodCondition ? 'border-[#EF4444]' : 'border-[#E5EBE7]'
            }`}
          >
            <input
              type="checkbox"
              checked={goodCondition}
              onChange={(e) => setGoodCondition(e.target.checked)}
              className="accent-[#147A42] w-4 h-4"
            />
            <span className="text-xs font-bold text-[#16221B]">
              Kondisi layak &amp; kemasannya aman
            </span>
          </label>
        </div>

        <div className="bg-white rounded-2xl p-3.5 border border-[#E5EBE7] space-y-1.5">
          <p className="text-xs font-bold text-[#25372C]">Penilaian layanan</p>
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setRating(s)}
                className="cursor-pointer"
              >
                <Star
                  className={`w-5.5 h-5.5 ${
                    s <= rating ? 'text-[#F59E0B] fill-[#F59E0B]' : 'text-[#CBD5CE]'
                  }`}
                />
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-3.5 border border-[#E5EBE7] space-y-1.5">
          <p className="text-xs font-bold text-[#25372C]">Pesan / ucapan (opsional)</p>
          <textarea
            rows={2}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full p-2.5 rounded-xl border border-[#DCE3DF] text-xs font-medium focus:outline-none focus:border-[#147A42]"
          />
        </div>
        {apiErr && <ErrorAlert title="Gagal Konfirmasi" message={apiErr} />}
      </div>

      <div className="p-4 bg-white border-t border-[#E5EBE7]">
        <button
          type="button"
          disabled={submitting}
          onClick={handleConfirm}
          className={`w-full py-3.5 rounded-xl font-bold text-sm shadow-sm cursor-pointer disabled:opacity-60 ${
            showError && !isValid
              ? 'bg-[#DC2626] text-white'
              : 'bg-[#147A42] text-white'
          }`}
        >
          {submitting
            ? 'Mengunggah & Menyimpan...'
            : showError && !isValid
            ? 'Lengkapi Bukti & Checklist'
            : 'Konfirmasi & Selesaikan'}
        </button>
      </div>
    </div>
  );
};

export const ConfirmDoneScreen: React.FC<{
  request: AidRequest;
  onNavigate: (s: ScreenId) => void;
}> = ({ request, onNavigate }) => (
  <div className="flex-1 bg-[#F7F9F8] flex flex-col justify-between">
    <div className="asakita-gradient text-white rounded-b-[28px] pb-6 pt-1 px-2 text-center shadow-sm">
      <TopHeader title="Status Penyaluran" light onBack={() => onNavigate('home')} />
      <div className="flex flex-col items-center mt-1.5">
        <CheckBadge3D size={86} />
        <h2 className="text-xl font-extrabold mt-1.5">Selesai!</h2>
        <span className="mt-1 px-3 py-0.5 rounded-full bg-black/15 text-[10.5px] font-bold">
          {request.id} • Tuntas &amp; Terverifikasi
        </span>
      </div>
    </div>

    <div className="p-4 space-y-3 my-auto">
      <div className="bg-white rounded-2xl p-3.5 border border-[#E5EBE7] asakita-card-shadow">
        <p className="text-xs font-extrabold text-[#16221B]">Paket Diterima</p>
        <p className="text-[11.5px] text-[#55695E] mt-1">
          {request.items.join(' • ')} • 15 Des 2026, 15:42
        </p>
      </div>

      <div className="bg-[#EEF8F2] rounded-2xl p-3.5 border border-[#CFE3D6]">
        <p className="text-xs font-extrabold text-[#147A42]">Bukti dua sisi terverifikasi</p>
        <p className="text-[11.5px] text-[#355A45] mt-1 leading-relaxed">
          Terima kasih telah menjaga amanah. Semoga membawa manfaat bagi keluarga.
        </p>
      </div>
    </div>

    <div className="p-4 space-y-2 bg-white border-t border-[#E5EBE7]">
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className="w-full py-3 rounded-xl bg-[#147A42] text-white font-bold text-sm cursor-pointer"
      >
        Kembali ke Beranda
      </button>
      <button
        type="button"
        onClick={() => onNavigate('history')}
        className="w-full py-3 rounded-xl border border-[#DCE3DF] text-[#147A42] font-bold text-sm cursor-pointer"
      >
        Lihat Riwayat
      </button>
    </div>
  </div>
);

export const AppealScreen: React.FC<{
  onBack: () => void;
  onGoHistory: () => void;
  onSubmitAppeal?: (payload: { reasonType: string; notes: string }) => Promise<string | void> | void;
}> = ({ onBack, onGoHistory, onSubmitAppeal }) => {
  const [reasonType, setReasonType] = useState('darurat');
  const [notes, setNotes] = useState(
    'Dokumen keterangan domisili telah difoto ulang dengan pencahayaan terang dan kebutuhan mendesak.'
  );
  const [attached, setAttached] = useState(true);
  const [submittedModal, setSubmittedModal] = useState(false);
  const [ticketCode, setTicketCode] = useState('#BND-102');
  const [err, setErr] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const reasons = [
    { id: 'verifikasi', label: 'Alasan penolakan (Verifikasi tidak sesuai)' },
    { id: 'darurat', label: 'Kebutuhan mendesak (Pengajuan ditolak saat darurat)' },
    { id: 'kendala', label: 'Kendala penyaluran (Status selesai namun belum sesuai)' },
  ];

  const handleSubmit = async () => {
    setErr(null);
    if (notes.trim().length < 20) {
      setErr('Alasan banding minimal 20 karakter.');
      return;
    }
    if (!onSubmitAppeal) {
      setSubmittedModal(true);
      return;
    }
    setSubmitting(true);
    try {
      const id = await onSubmitAppeal({ reasonType, notes });
      if (id) setTicketCode(`#BND-${id.slice(-4).toUpperCase()}`);
      setSubmittedModal(true);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Gagal mengirim banding.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 bg-[#F7F9F8] flex flex-col relative">
      <TopHeader title="Kanal Banding" onBack={onBack} />

      <div className="flex-1 p-4 space-y-3.5 overflow-y-auto">
        <div>
          <h2 className="text-[17px] font-extrabold text-[#16221B]">Kami siap mendengarkan.</h2>
          <p className="text-[11px] text-[#5B6E63] mt-0.5">
            Jelaskan situasi Anda tanpa kehilangan hak atas privasi.
          </p>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold text-[#25372C]">Pilih Alasan Banding</p>
          {reasons.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setReasonType(r.id)}
              className={`w-full p-3 rounded-xl border text-left text-xs font-bold flex items-center gap-2.5 cursor-pointer ${
                reasonType === r.id
                  ? 'bg-[#EAF6EF] border-[#147A42] text-[#0E5D32]'
                  : 'bg-white border-[#E5EBE7] text-[#283B30]'
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                  reasonType === r.id ? 'border-[#147A42] bg-[#147A42]' : 'border-[#BACAC0]'
                }`}
              >
                {reasonType === r.id && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
              </span>
              <span>{r.label}</span>
            </button>
          ))}
        </div>

        <div>
          <label className="block text-xs font-bold text-[#25372C] mb-1">Alasan banding</label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full p-3 rounded-xl bg-white border border-[#DCE3DF] text-xs font-medium focus:outline-none focus:border-[#147A42]"
          />
        </div>

        <button
          type="button"
          onClick={() => setAttached(true)}
          className="w-full py-2.5 px-3.5 rounded-xl bg-white border border-[#CFE3D6] text-xs font-bold text-[#147A42] flex items-center justify-between cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <FileCheck2 className="w-4 h-4" />
            <span>Lampirkan surat_rekom.pdf</span>
          </span>
          {attached && <Check className="w-4 h-4" />}
        </button>
        {err && <ErrorAlert title="Banding Gagal Dikirim" message={err} />}
      </div>

      <div className="p-4 bg-white border-t border-[#E5EBE7]">
        <button
          type="button"
          disabled={submitting}
          onClick={handleSubmit}
          className="w-full py-3.5 rounded-xl bg-[#147A42] disabled:opacity-60 text-white font-bold text-sm shadow-sm cursor-pointer"
        >
          {submitting ? 'Mengirim Banding...' : 'Kirim Banding'}
        </button>
      </div>

      <ModalSheet open={submittedModal} onClose={() => setSubmittedModal(false)}>
        <div className="flex flex-col items-center text-center space-y-3">
          <CheckBadge3D size={86} />
          <h3 className="text-base font-extrabold text-[#16221B]">Banding Berhasil Dikirim</h3>
          <span className="px-3 py-0.5 rounded-full bg-[#EAF6EF] text-[#147A42] text-xs font-extrabold">
            Tiket {ticketCode} Terdaftar
          </span>
          <p className="text-xs text-[#55695E] leading-relaxed">
            Tim kurasi independen akan meninjau dalam 2x24 jam. Anda akan menerima notifikasi via
            WhatsApp.
          </p>
          <button
            type="button"
            onClick={() => {
              setSubmittedModal(false);
              onGoHistory();
            }}
            className="w-full py-3 rounded-xl bg-[#147A42] text-white font-bold text-sm cursor-pointer"
          >
            Kembali ke Riwayat
          </button>
        </div>
      </ModalSheet>
    </div>
  );
};
