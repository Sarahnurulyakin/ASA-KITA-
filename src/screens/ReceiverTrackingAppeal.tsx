import React, { useEffect, useState } from 'react';
import {
  Camera,
  Check,
  FileCheck2,
  Star,
} from 'lucide-react';
import {
  CheckBadge3D,
  GroceryBag3D,
  ParcelPhotoIllustration,
  WarningTriangle3D,
} from '../components/Illustrations';
import { ErrorAlert, ModalSheet, TopHeader } from '../components/ui/Primitives';
import { asakitaApi, ShipmentViewDto } from '../api/asakitaApi';
import { ProofReuploadCard } from '../components/ProofReupload';
import { ApiError } from '../api/client';
import { errorText } from '../api/labels';
import { AidRequest, ScreenId } from '../types/asakita';

/**
 * Status penyaluran untuk CP. Semua status dibaca dari BE (pengajuan + pengiriman aktif),
 * dan layar selalu menjawab: "sekarang menunggu siapa, dan apa yang harus saya lakukan?"
 */
const CP_STEPS = ['Diajukan', 'Diverifikasi', 'Dicocokkan', 'Ongkir', 'Dikirim', 'Diterima', 'Selesai'];

function cpStage(request: AidRequest, shipment: ShipmentViewDto | null): {
  step: number;
  title: string;
  body: string;
  action?: 'approve-fee' | 'confirm-receipt';
} {
  const raw = request.backendStatus ?? '';
  if (raw === 'DIAJUKAN' || request.status === 'diajukan')
    return { step: 0, title: 'Menunggu verifikasi Admin', body: 'Admin sedang memeriksa pengajuan Anda. Anda akan diberi tahu lewat notifikasi.' };
  if (raw === 'TERPENUHI' || request.status === 'selesai')
    return { step: 6, title: 'Pengajuan terpenuhi', body: 'Terima kasih. Transaksi sudah diselesaikan Admin.' };
  if (!shipment) {
    if (raw === 'DALAM_PROSES')
      return { step: 2, title: 'Menunggu persetujuan donatur', body: 'Admin sudah mencocokkan pengajuan Anda dengan donatur. Donatur sedang memutuskan.' };
    return { step: 1, title: 'Menunggu dicocokkan dengan donatur', body: 'Pengajuan sudah terverifikasi. Admin akan mencarikan hibah yang cocok.' };
  }
  switch (shipment.status) {
    case 'MENUNGGU_RINCIAN':
      return { step: 2, title: 'Donatur setuju, rincian kirim sedang disiapkan', body: shipment.method === 'METODE_1' ? 'Donatur sedang mengisi cara pengiriman.' : 'Admin ASA KITA sedang menyiapkan kurir dan ongkir.' };
    case 'MENUNGGU_PERSETUJUAN_ONGKIR':
    case 'MENUNGGU_PERSETUJUAN_ULANG':
      return { step: 3, title: 'Anda perlu menyetujui ongkir', body: 'Barang belum bisa dikirim sebelum Anda menyetujui atau menolak ongkir di bawah.', action: 'approve-fee' };
    case 'SIAP_DIKIRIM':
    case 'KURIR_DIPESAN':
      return { step: 4, title: 'Siap dikirim', body: shipment.method === 'METODE_1' ? 'Donatur akan segera mengirim barang.' : 'Kurir sudah/akan dipesan oleh ASA KITA.' };
    case 'DIKIRIM':
      return { step: 4, title: 'Barang dalam perjalanan', body: 'Saat barang tiba, konfirmasi penerimaan dengan foto bukti.', action: 'confirm-receipt' };
    case 'DITERIMA':
      return { step: 5, title: 'Penerimaan tercatat', body: 'Admin sedang memeriksa bukti terima Anda untuk menyelesaikan transaksi.' };
    case 'SELESAI':
      return { step: 6, title: 'Selesai', body: 'Transaksi tuntas. Terima kasih.' };
    default:
      return { step: 1, title: shipment.displayLabel, body: 'Pengiriman ini dihentikan. Admin akan mencarikan donatur lain bila memungkinkan.' };
  }
}

/** Status BE yang masih boleh dibatalkan CP (T-REQ-07). */
const CANCELLABLE = ['DIAJUKAN', 'PERLU_REVISI', 'TERVERIFIKASI', 'DALAM_PROSES'];
const CANCEL_REASONS = [
  { code: 'KEBUTUHAN_TERPENUHI_PIHAK_LAIN', label: 'Sudah terpenuhi dari pihak lain' },
  { code: 'KEBUTUHAN_BERUBAH', label: 'Kebutuhan berubah' },
  { code: 'SALAH_INPUT', label: 'Salah mengisi pengajuan' },
  { code: 'LAINNYA', label: 'Alasan lain' },
];

export const TrackScreen: React.FC<{
  request: AidRequest;
  onBack: () => void;
  onConfirmReceipt: () => void;
  onRefresh?: () => void;
}> = ({ request, onBack, onConfirmReceipt, onRefresh }) => {
  const [shipment, setShipment] = useState<ShipmentViewDto | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [quoteActionMsg, setQuoteActionMsg] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('ONGKIR_TERLALU_MAHAL');
  const [busy, setBusy] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState(CANCEL_REASONS[0].code);
  const [cancelErr, setCancelErr] = useState<string | null>(null);
  const canCancel =
    !!request.backendId &&
    CANCELLABLE.includes(request.backendStatus ?? '') &&
    !request.activeShipmentId;

  const doCancel = async () => {
    if (!request.backendId) return;
    setBusy(true);
    setCancelErr(null);
    try {
      await asakitaApi.cancelAidRequest(request.backendId, cancelReason);
      setCancelOpen(false);
      onRefresh?.();
      onBack();
    } catch (e) {
      setCancelErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };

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
      .catch((e) => {
        if (active) setLoadErr(e instanceof ApiError ? e.message : 'Gagal memuat status pengiriman.');
      });
    return () => {
      active = false;
    };
  }, [request.activeShipmentId]);

  const handleQuoteDecision = async (approve: boolean) => {
    if (!shipment?.pendingQuote) return;
    setQuoteActionMsg(null);
    setBusy(true);
    try {
      if (approve) {
        await asakitaApi.approveQuote(shipment.id, shipment.pendingQuote.id, shipment.pendingQuote.version);
        setQuoteActionMsg('Ongkir disetujui. Pengiriman siap diproses.');
      } else {
        await asakitaApi.rejectQuote(shipment.id, shipment.pendingQuote.id, rejectReason);
        setQuoteActionMsg('Ongkir ditolak. Pengirim akan mengajukan rincian baru.');
      }
      setShipment(await asakitaApi.getShipment(shipment.id));
      onRefresh?.();
    } catch (e) {
      setQuoteActionMsg(e instanceof ApiError ? e.message : 'Gagal memproses keputusan ongkir.');
    } finally {
      setBusy(false);
    }
  };

  const stage = cpStage(request, shipment);

  return (
    <div className="flex-1 bg-[#F7F9F8] flex flex-col relative">
      <div className="asakita-gradient text-white rounded-b-[28px] pb-5 pt-1 px-2 text-center shadow-sm">
        <TopHeader title="Status Penyaluran" light onBack={onBack} />
        <div className="flex flex-col items-center px-4 mt-1">
          <GroceryBag3D size={70} />
          <h2 className="text-lg font-extrabold mt-1">{request.itemName}</h2>
          <span className="mt-1 px-3 py-0.5 rounded-full bg-black/15 text-[10.5px] font-bold">
            {request.id} • {request.statusLabel}
          </span>
          {/* Status stepper (komponen Figma): Diajukan → Verifikasi → Dikirim → Selesai */}
          <div className="mt-3 w-full grid grid-cols-4 gap-1 p-1 rounded-full bg-black/15 text-[10.5px] font-semibold">
            {[
              { label: 'Diajukan', from: 0 },
              { label: 'Verifikasi', from: 1 },
              { label: 'Dikirim', from: 4 },
              { label: 'Selesai', from: 6 },
            ].map((p, i, arr) => {
              const active = stage.step >= p.from && (i === arr.length - 1 || stage.step < arr[i + 1].from);
              const done = stage.step >= p.from;
              return (
                <span
                  key={p.label}
                  className={`py-1.5 rounded-full ${
                    active ? 'bg-white text-[#0B6E3D] font-bold' : done ? 'text-white' : 'text-white/55'
                  }`}
                >
                  {p.label}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex-1 p-4 space-y-3 overflow-y-auto">
        <div className="bg-white rounded-2xl p-3.5 border border-[#E5EBE7] asakita-card-shadow">
          <p className="text-xs font-extrabold text-[#16221B] mb-3">Progres</p>
          <ol className="space-y-1.5">
            {CP_STEPS.map((label, idx) => (
              <li key={label} className="flex items-center gap-2 text-[11.5px]">
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                    idx < stage.step || stage.step === 6
                      ? 'bg-[#147A42] text-white'
                      : idx === stage.step
                      ? 'bg-[#FEF3C7] text-[#B45309] border border-[#F59E0B]'
                      : 'bg-[#F0F4F1] text-[#7D8F84]'
                  }`}
                >
                  {idx < stage.step || stage.step === 6 ? <Check className="w-3 h-3" /> : idx + 1}
                </span>
                <span className={idx === stage.step ? 'font-extrabold text-[#16221B]' : 'text-[#5B6E63]'}>{label}</span>
              </li>
            ))}
          </ol>
        </div>

        <div
          className={`rounded-2xl p-3.5 border ${
            stage.action ? 'bg-[#FFFBEB] border-[#FDE68A]' : 'bg-[#EEF8F2] border-[#CFE3D6]'
          }`}
        >
          <p className={`text-[10.5px] font-bold ${stage.action ? 'text-[#B45309]' : 'text-[#147A42]'}`}>
            {stage.action ? 'PERLU TINDAKAN ANDA' : 'SEKARANG'}
          </p>
          <p className="text-sm font-extrabold text-[#16221B] mt-0.5">{stage.title}</p>
          <p className="text-[11.5px] text-[#3B4F43] mt-1 leading-relaxed">{stage.body}</p>
        </div>

        {loadErr && <ErrorAlert title="Status pengiriman" message={loadErr} />}
        <ProofReuploadCard
          shipmentId={shipment?.id}
          shipment={shipment}
          onReplaced={() => {
            if (shipment) void asakitaApi.getShipment(shipment.id).then(setShipment);
          }}
        />

        {shipment && (
          <div className="bg-white rounded-2xl p-3.5 border border-[#E5EBE7] asakita-card-shadow space-y-1 text-[11.5px]">
            <p className="text-xs font-extrabold text-[#16221B] mb-1">Detail pengiriman</p>
            <p>
              <b>Barang:</b> {shipment.item.name} · {shipment.item.qtyAllocated} {shipment.item.unit}
            </p>
            <p>
              <b>Dari:</b> {shipment.donor?.label ?? 'Donatur'} ·{' '}
              {shipment.method === 'METODE_1' ? 'dikirim donatur' : 'diatur ASA KITA'}
            </p>
            {shipment.courier?.name && (
              <p>
                <b>Kurir:</b> {shipment.courier.name}
                {shipment.courier.trackingNo ? ` · resi ${shipment.courier.trackingNo}` : ''}
              </p>
            )}
            {shipment.approvedFee !== null && (
              <p>
                <b>Ongkir disetujui:</b> Rp{shipment.approvedFee.toLocaleString('id-ID')}
              </p>
            )}
            {shipment.eta && (
              <p>
                <b>Perkiraan tiba:</b> {new Date(shipment.eta).toLocaleString('id-ID')}
              </p>
            )}
          </div>
        )}

        {stage.action === 'approve-fee' && shipment?.pendingQuote && (
          <div className="bg-white rounded-2xl p-3.5 border border-[#FDE68A] space-y-2">
            <p className="text-xs font-extrabold text-[#B45309]">Persetujuan ongkir</p>
            <p className="text-[11.5px] text-[#78350F]">
              {shipment.pendingQuote.courierService ?? 'Kurir'} • <b>Rp{shipment.pendingQuote.amount.toLocaleString('id-ID')}</b>
              <br />
              Cara bayar:{' '}
              {shipment.pendingQuote.paymentMode === 'BAYAR_DI_TUJUAN'
                ? 'dibayar organisasi saat barang tiba'
                : 'dibayar organisasi saat kurir dipesan'}
              <br />
              Batas keputusan: {new Date(shipment.pendingQuote.deadline).toLocaleString('id-ID')}
            </p>
            <select
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="w-full px-2 py-1.5 rounded-lg border border-[#E5EBE7] text-[11px]"
              aria-label="Alasan bila menolak"
            >
              <option value="ONGKIR_TERLALU_MAHAL">Bila menolak: ongkir terlalu mahal</option>
              <option value="TIDAK_ADA_DANA">Bila menolak: organisasi tidak punya dana</option>
              <option value="JADWAL_TIDAK_SESUAI">Bila menolak: jadwal tidak sesuai</option>
            </select>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleQuoteDecision(false)}
                className="py-2 rounded-xl border border-[#DC2626] text-[#DC2626] text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                Tolak
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleQuoteDecision(true)}
                className="py-2 rounded-xl bg-[#147A42] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                Setujui ongkir
              </button>
            </div>
          </div>
        )}
        {quoteActionMsg && (
          <div className="rounded-xl bg-[#EEF8F2] border border-[#CFE3D6] p-3 text-xs font-bold text-[#147A42]">
            {quoteActionMsg}
          </div>
        )}
        {canCancel && (
          <div className="rounded-2xl bg-white border border-[#ECEFEA] p-3.5">
            <p className="text-xs font-extrabold text-[#182B23]">Kebutuhan sudah terpenuhi?</p>
            <p className="text-[10.5px] text-[#65736C] mt-0.5">
              Batalkan pengajuan agar bantuan dialihkan ke yang lebih membutuhkan. Bisa dilakukan sebelum donatur
              menyetujui pengiriman.
            </p>
            <button
              type="button"
              onClick={() => {
                setCancelErr(null);
                setCancelOpen(true);
              }}
              className="mt-2.5 w-full py-2.5 rounded-xl bg-[#FBEAE7] text-[#A32B2B] text-xs font-bold cursor-pointer"
            >
              Batalkan pengajuan
            </button>
          </div>
        )}
      </div>

      <ModalSheet open={cancelOpen} onClose={() => setCancelOpen(false)} title="Batalkan pengajuan?">
        <p className="text-[11.5px] text-[#65736C] -mt-1 mb-3">
          Pengajuan {request.itemName}{request.qtyRequested ? ` (${request.qtyRequested} ${request.unit ?? ''})` : ''} akan ditutup. Pengajuan yang dibatalkan tidak bisa dibuka lagi;
          bila masih butuh, ajukan baru.
        </p>
        <label className="block text-[11px] font-bold text-[#182B23] mb-1">Alasan</label>
        <select
          value={cancelReason}
          onChange={(e) => setCancelReason(e.target.value)}
          className="w-full h-11 px-3 rounded-[14px] bg-[#F8FAF9] border border-[#ECEFEA] text-[12.5px]"
        >
          {CANCEL_REASONS.map((r) => (
            <option key={r.code} value={r.code}>
              {r.label}
            </option>
          ))}
        </select>
        {cancelErr && <p className="mt-2 text-[11px] font-semibold text-[#DC2626]">{cancelErr}</p>}
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => setCancelOpen(false)}
            className="flex-1 h-11 rounded-[14px] bg-[#F3F4F2] text-[12px] font-bold cursor-pointer"
          >
            Tidak jadi
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void doCancel()}
            className="flex-1 h-11 rounded-[14px] bg-[#DC2626] disabled:opacity-50 text-white text-[12px] font-bold cursor-pointer"
          >
            {busy ? 'Membatalkan…' : 'Ya, batalkan'}
          </button>
        </div>
      </ModalSheet>

      {stage.action === 'confirm-receipt' && (
        <div className="p-4 bg-white border-t border-[#E5EBE7]">
          <button
            type="button"
            onClick={onConfirmReceipt}
            className="w-full py-3.5 rounded-xl bg-[#147A42] text-white font-bold text-sm shadow-sm cursor-pointer"
          >
            Konfirmasi Barang Diterima
          </button>
        </div>
      )}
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
  onComplete: (
    rating: number,
    message: string,
    photoFile: File | null,
    extra: { qtyOk: boolean; fitOk: boolean; qtyReceived: number }
  ) => Promise<void> | void;
}> = ({ request, forceValidationError = false, onClearError, onBack, onComplete }) => {
  const [hasPhoto, setHasPhoto] = useState(false);
  const [qtyReceived, setQtyReceived] = useState<number>(request.qtyRequested ?? request.familyCount);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [matchItems, setMatchItems] = useState(!forceValidationError);
  const [goodCondition, setGoodCondition] = useState(!forceValidationError);
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState('');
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

  // Foto wajib (BE: 1–3 foto bukti). Centang sesuai/layak dikirim apa adanya ke BE.
  const isValid = hasPhoto && !!photoFile && qtyReceived >= 0;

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
      await onComplete(rating, message, photoFile, { qtyOk: matchItems, fitOk: goodCondition, qtyReceived });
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
            <label className="w-full py-5 rounded-2xl border border-dashed border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C] flex flex-col items-center justify-center gap-1.5 cursor-pointer">
              <Camera className="w-5 h-5" />
              <span className="text-xs font-extrabold">Unggah Foto Barang (tanpa wajah)</span>
              <input
                type="file"
                accept="image/jpeg,image/png"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null;
                  if (f) {
                    setPhotoFile(f);
                    setHasPhoto(true);
                    setShowError(false);
                  }
                }}
              />
            </label>
          </div>
        )}

        <label className="block bg-white rounded-xl border border-[#E5EBE7] p-3">
          <span className="text-xs font-bold text-[#16221B]">Jumlah yang diterima ({request.unit ?? 'unit'})</span>
          <input
            type="number"
            min={0}
            value={qtyReceived}
            onChange={(e) => setQtyReceived(Math.max(0, Number(e.target.value)))}
            className="mt-1 w-full px-2 py-1.5 rounded-lg border border-[#DCE3DF] text-sm"
          />
        </label>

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
