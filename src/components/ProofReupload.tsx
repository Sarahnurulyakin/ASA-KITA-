import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, Loader2, RefreshCcw } from 'lucide-react';
import { asakitaApi, ShipmentViewDto } from '../api/asakitaApi';
import { getAuthToken, uploadFileTwoStep } from '../api/client';
import { errorText } from '../api/labels';

const KIND_LABEL: Record<string, string> = { BUKTI_KIRIM: 'Foto bukti kirim', BUKTI_TERIMA: 'Foto bukti terima' };

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

/**
 * FR-048: Admin meminta foto bukti diunggah ulang (buram, ada wajah, tidak sesuai).
 * Kartu ini hanya muncul bila ada permintaan yang menunggu Anda, lalu mengganti fotonya.
 * Foto lama tidak dihapus, hanya ditandai sudah diganti.
 */
export const ProofReuploadCard: React.FC<{
  shipmentId: string | null | undefined;
  /** Data pengiriman yang sudah dimuat layar induk (opsional, agar tidak memuat dua kali). */
  shipment?: ShipmentViewDto | null;
  onReplaced?: () => void;
}> = ({ shipmentId, shipment: given, onReplaced }) => {
  const [loaded, setLoaded] = useState<ShipmentViewDto | null>(null);
  const [picked, setPicked] = useState<Record<string, File | null>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const inputs = useRef<Record<string, HTMLInputElement | null>>({});

  const load = useCallback(async () => {
    if (!shipmentId || !getAuthToken()) return;
    try {
      setLoaded(await asakitaApi.getShipment(shipmentId));
    } catch {
      setLoaded(null);
    }
  }, [shipmentId]);

  useEffect(() => {
    if (given === undefined) void load();
  }, [given, load]);

  const s = given === undefined ? loaded : given;
  const requests = s?.proofRequests ?? [];

  if (done && requests.length === 0) {
    return (
      <div className="rounded-2xl bg-[#EEF8F2] border border-[#CFE3D6] p-3.5 flex items-start gap-2.5">
        <CheckCircle2 className="w-4.5 h-4.5 text-[#147A42] shrink-0 mt-0.5" />
        <p className="text-[11.5px] text-[#16221B] leading-relaxed">
          Foto pengganti terkirim. Admin akan memeriksanya kembali. Terima kasih.
        </p>
      </div>
    );
  }
  if (!s || requests.length === 0) return null;

  const submit = async (fileId: string, kind: 'BUKTI_KIRIM' | 'BUKTI_TERIMA') => {
    const file = picked[fileId];
    if (!file) return;
    setBusyId(fileId);
    setError(null);
    try {
      const up = await uploadFileTwoStep({
        file,
        contentType: file.type === 'image/png' ? 'image/png' : 'image/jpeg',
        kind,
        subjectType: 'PENGIRIMAN',
        subjectId: s.id,
      });
      await asakitaApi.replaceProof(s.id, fileId, up.fileId);
      setPicked((p) => ({ ...p, [fileId]: null }));
      setDone(true);
      if (given === undefined) await load();
      onReplaced?.();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="rounded-2xl bg-[#FFF7EC] border border-[#F6D9B0] p-4 space-y-3">
      <div className="flex items-start gap-2.5">
        <span className="w-9 h-9 rounded-xl bg-white text-[#B45309] flex items-center justify-center shrink-0">
          <RefreshCcw className="w-4.5 h-4.5" />
        </span>
        <div>
          <p className="text-[12.5px] font-extrabold text-[#16221B]">Admin meminta foto ulang</p>
          <p className="text-[11px] text-[#5B6E63] leading-relaxed">
            Ambil foto baru yang jelas, tanpa wajah orang. Foto lama tetap tersimpan untuk catatan.
          </p>
        </div>
      </div>
      {requests.map((r) => {
        const file = picked[r.fileId] ?? null;
        const busy = busyId === r.fileId;
        return (
          <div key={r.fileId} className="rounded-xl bg-white p-3 space-y-2.5">
            <p className="text-[11px] text-[#5B6E63]">
              <b className="text-[#16221B]">{KIND_LABEL[r.kind] ?? r.kind}</b> · diminta {fmtDate(r.requestedAt)}
            </p>
            {r.reason && (
              <p className="text-[11.5px] text-[#16221B] bg-[#F7F9F8] rounded-lg px-2.5 py-2 leading-relaxed">“{r.reason}”</p>
            )}
            <input
              ref={(el) => {
                inputs.current[r.fileId] = el;
              }}
              type="file"
              accept="image/jpeg,image/png"
              capture="environment"
              className="hidden"
              onChange={(e) => setPicked((p) => ({ ...p, [r.fileId]: e.target.files?.[0] ?? null }))}
            />
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => inputs.current[r.fileId]?.click()}
                className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-[#EEF8F2] text-[#147A42] text-[11.5px] font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Camera className="w-4 h-4 shrink-0" />
                <span className="truncate">{file ? file.name : 'Pilih foto baru'}</span>
              </button>
              <button
                type="button"
                disabled={!file || busy}
                onClick={() => void submit(r.fileId, r.kind)}
                className="h-10 px-3.5 rounded-xl bg-[#147A42] text-white text-[11.5px] font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Kirim
              </button>
            </div>
          </div>
        );
      })}
      {error && <p className="text-[11px] text-[#A32B2B]">{error}</p>}
    </div>
  );
};
