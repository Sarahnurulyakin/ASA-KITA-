import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  FileText,
  HelpCircle,
  Lightbulb,
  GitCompare,
  History,
  LayoutDashboard,
  LogOut,
  Package,
  RefreshCw,
  Scale,
  Search,
  Truck,
  UserCheck,
  X,
} from 'lucide-react';
import {
  AdminAppealItemDto,
  AdminAuditLogRowDto,
  AdminKpisDto,
  AdminAidRequestRowDto,
  AdminMatchQueueItemDto,
  AdminMatchRowDto,
  AdminOrgMembersDto,
  AdminSearchHitDto,
  AdminSearchType,
  AdminQueueItemDto,
  AdminShipmentRowDto,
  AdminSubjectDetailDto,
  asakitaApi,
  CandidateRunResultDto,
  CourierServiceDto,
  ShipmentViewDto,
} from '../api/asakitaApi';
import { ApiError, uploadFileTwoStep } from '../api/client';
import { shortCode } from '../api/mappers';
import { AsakitaShieldLogo } from '../components/Illustrations';
import {
  APPEAL_TYPE_LABEL,
  errorText,
  fmtDateTime,
  fmtRupiah,
  SHIPMENT_STATUS,
  SUBJECT_STATUS_LABEL,
  URGENCY_LABEL,
  WAITING_LABEL,
} from '../api/labels';

/* =====================================================================
 * Konsol Admin ASA KITA
 * Semua data dibaca langsung dari BE. Menu disusun sesuai urutan kerja:
 *   1 Akun → 2 Hibah → 3 Pengajuan → 4 Matching → 5 Pengiriman → 6 Banding → Audit
 * ===================================================================== */

type QueueType = 'DONATUR' | 'ORGANISASI' | 'CP' | 'PENGAJUAN' | 'HIBAH';
type Stage = 'ringkasan' | 'akun' | 'hibah' | 'pengajuan' | 'matching' | 'pengiriman' | 'banding' | 'data' | 'audit';
type CheckResult = 'LOLOS' | 'GAGAL' | 'TIDAK_BERLAKU';

const STAGES: {
  id: Stage;
  step?: number;
  label: string;
  icon: React.ElementType;
  desc: string;
}[] = [
  {
    id: 'ringkasan',
    label: 'Ringkasan',
    icon: LayoutDashboard,
    desc: 'Apa yang menunggu Anda hari ini',
  },
  {
    id: 'akun',
    step: 1,
    label: 'Verifikasi Akun',
    icon: UserCheck,
    desc: 'CP, organisasi, dan donatur baru',
  },
  {
    id: 'hibah',
    step: 2,
    label: 'Verifikasi Hibah',
    icon: Package,
    desc: 'Barang/makanan yang ditawarkan donatur',
  },
  {
    id: 'pengajuan',
    step: 3,
    label: 'Kurasi Pengajuan',
    icon: ClipboardList,
    desc: 'Kebutuhan yang diajukan organisasi',
  },
  {
    id: 'matching',
    step: 4,
    label: 'Matching',
    icon: GitCompare,
    desc: 'Pasangkan hibah dengan pengajuan',
  },
  {
    id: 'pengiriman',
    step: 5,
    label: 'Pengiriman',
    icon: Truck,
    desc: 'Pantau dan selesaikan penyaluran',
  },
  {
    id: 'banding',
    step: 6,
    label: 'Banding',
    icon: Scale,
    desc: 'Keberatan atas keputusan',
  },
  {
    id: 'data',
    label: 'Cari & Data',
    icon: Search,
    desc: 'Cari ID, lihat semua pengajuan, kelola CP organisasi',
  },
  {
    id: 'audit',
    label: 'Audit Log',
    icon: History,
    desc: 'Jejak semua tindakan',
  },
];

const REASON_CODES = [
  { code: 'DOKUMEN_TIDAK_TERBACA', label: 'Dokumen tidak terbaca / buram' },
  { code: 'DATA_TIDAK_SESUAI', label: 'Data tidak sesuai dengan bukti' },
  { code: 'DOKUMEN_KURANG', label: 'Dokumen kurang lengkap' },
  { code: 'DUPLIKAT', label: 'Terindikasi duplikat' },
  { code: 'TIDAK_MEMENUHI_SYARAT', label: 'Tidak memenuhi syarat' },
  { code: 'LAINNYA', label: 'Lainnya (jelaskan di catatan)' },
];

const MATCH_CHECKLIST = [
  {
    itemCode: 'CK-MAT-01',
    label: 'Donatur & organisasi masih TERVERIFIKASI, tanpa tanda',
  },
  { itemCode: 'CK-MAT-02', label: 'Item sama, alokasi benar' },
  { itemCode: 'CK-MAT-03', label: 'Jarak dan metode kirim masuk akal' },
  { itemCode: 'CK-MAT-04', label: 'Tidak ada konflik kepentingan' },
  { itemCode: 'CK-MAT-05', label: 'Bila bukan rekomendasi: alasan tertulis' },
  {
    itemCode: 'CK-MAT-06',
    label: 'Makanan: sisa layak cukup untuk respons dan kirim',
  },
];

/* ---------------------------------------------------------------- UI kecil */

type Notice = { tone: 'ok' | 'err'; text: string } | null;

const Badge: React.FC<{
  tone?: 'green' | 'amber' | 'red' | 'blue' | 'slate';
  children: React.ReactNode;
}> = ({ tone = 'slate', children }) => {
  const cls = {
    green: 'bg-[#E7F6EC] text-[#0B6E3D]',
    amber: 'bg-[#FBF6E3] text-[#805D20]',
    red: 'bg-[#FBEAE7] text-[#A32B2B]',
    blue: 'bg-[#EAF2FB] text-[#284D71]',
    slate: 'bg-[#F3F4F2] text-[#3C4A43]',
  }[tone];
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold whitespace-nowrap ${cls}`}
    >
      {children}
    </span>
  );
};

const Btn: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'ghost' | 'danger';
  }
> = ({ variant = 'primary', className = '', ...rest }) => {
  const cls = {
    primary: 'bg-[#0B6E3D] text-white hover:bg-[#095A32] shadow-[0_6px_16px_rgba(11,110,61,0.18)]',
    ghost: 'bg-[#E7F6EC] text-[#0B6E3D] hover:bg-[#D6EFDF]',
    danger: 'bg-[#FBEAE7] text-[#A32B2B] hover:bg-[#F6D9D4]',
  }[variant];
  return (
    <button
      {...rest}
      className={`inline-flex items-center justify-center gap-1.5 min-h-10 px-4 py-2.5 rounded-[14px] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${cls} ${className}`}
    />
  );
};

const Card: React.FC<{
  title?: string;
  subtitle?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, subtitle, right, children }) => (
  <section className="bg-white rounded-[24px] p-6 shadow-[0_1px_2px_rgba(24,43,35,0.04)]">
    {(title || right) && (
      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div className="min-w-0">
          {title && <h3 className="text-[17px] font-bold text-[#182B23]">{title}</h3>}
          {subtitle && <p className="text-xs text-[#65736C] mt-1 leading-relaxed">{subtitle}</p>}
        </div>
        {right}
      </div>
    )}
    {children}
  </section>
);

const Field: React.FC<{
  label: string;
  hint?: string;
  children: React.ReactNode;
}> = ({ label, hint, children }) => (
  <label className="block">
    <span className="block text-[11.5px] font-bold text-[#182B23] mb-1.5">{label}</span>
    {children}
    {hint && <span className="block text-[10.5px] text-[#65736C] mt-1">{hint}</span>}
  </label>
);

const inputCls =
  'w-full px-3.5 py-2.5 rounded-[14px] border border-[#E3E8E4] bg-[#F8FAF9] text-xs text-[#182B23] focus:outline-none focus:border-[#0B6E3D] focus:bg-white';

const Empty: React.FC<{ text: string; done?: boolean }> = ({ text, done }) => {
  const loading = text.startsWith('Memuat');
  return (
    <div className={`flex flex-col items-center text-center gap-3 ${done || loading ? 'py-10' : 'py-6'}`}>
      <span
        className={`rounded-[18px] flex items-center justify-center ${
          loading
            ? 'w-14 h-14 bg-[#F3F4F2] text-[#65736C]'
            : done
              ? 'w-14 h-14 bg-[#E7F6EC] text-[#0B6E3D]'
              : 'w-11 h-11 bg-[#F3F4F2] text-[#9AA59F]'
        }`}
      >
        {loading ? (
          <RefreshCw className="w-6 h-6 animate-spin" />
        ) : done ? (
          <CheckCircle2 className="w-7 h-7" />
        ) : (
          <FileText className="w-5 h-5" />
        )}
      </span>
      <p className="text-[12.5px] text-[#65736C] max-w-sm">{text}</p>
    </div>
  );
};

/** Tab "segmented pill" dari komponen Figma. */
const PillTabs: React.FC<{
  tabs: { id: string; label: string; count?: number }[];
  value: string;
  onChange: (id: string) => void;
}> = ({ tabs, value, onChange }) => (
  <div className="inline-flex max-w-full overflow-x-auto no-scrollbar gap-1 p-1 rounded-full bg-[#F3F4F2]">
    {tabs.map((t) => {
      const active = t.id === value;
      return (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={`shrink-0 whitespace-nowrap px-3.5 py-1.5 rounded-full text-[11.5px] transition-colors cursor-pointer flex items-center gap-1.5 ${
            active ? 'bg-[#0B6E3D] text-white font-bold shadow-sm' : 'text-[#65736C] hover:text-[#182B23]'
          }`}
        >
          {t.label}
          {t.count !== undefined && (
            <span
              className={`min-w-5 px-1.5 rounded-full text-[10px] font-bold ${
                active ? 'bg-white/20' : t.count > 0 ? 'bg-[#F97316] text-white' : 'bg-white text-[#65736C]'
              }`}
            >
              {t.count}
            </span>
          )}
        </button>
      );
    })}
  </div>
);

function initialsOf(label: string): string {
  const words = label
    .replace(/[^\p{L}\p{N} ]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
  return (
    words
      .slice(0, 2)
      .map((w) => w[0])
      .join('') || '?'
  ).toUpperCase();
}

function timeAgo(iso: string): string {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (m < 60) return `${m} menit lalu`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h} jam lalu`;
  return `${Math.round(h / 24)} hari lalu`;
}

const NoticeBar: React.FC<{ notice: Notice; onClose: () => void }> = ({ notice, onClose }) =>
  notice ? (
    <div
      className={`flex items-start gap-2 rounded-[18px] px-4 py-3 text-xs font-semibold ${
        notice.tone === 'ok' ? 'bg-[#E7F6EC] text-[#0B6E3D]' : 'bg-[#FBEAE7] text-[#A32B2B]'
      }`}
    >
      {notice.tone === 'ok' ? (
        <CheckCircle2 className="w-4 h-4 shrink-0" />
      ) : (
        <AlertTriangle className="w-4 h-4 shrink-0" />
      )}
      <span className="flex-1">{notice.text}</span>
      <button onClick={onClose} className="cursor-pointer" aria-label="Tutup">
        <X className="w-4 h-4" />
      </button>
    </div>
  ) : null;

const Drawer: React.FC<{
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ title, onClose, children }) => (
  <div className="fixed inset-0 z-40 flex justify-end bg-[#182B23]/35 backdrop-blur-[2px]" onClick={onClose}>
    <div
      className="w-full max-w-2xl h-full bg-[#FAF3EA] overflow-y-auto shadow-2xl animate-pop-in"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="sticky top-0 z-10 bg-[#FAF3EA]/95 backdrop-blur px-6 py-4 flex items-center justify-between">
        <h2 className="text-[20px] font-bold text-[#182B23]">{title}</h2>
        <button
          onClick={onClose}
          className="w-10 h-10 rounded-[14px] bg-white hover:bg-[#F3F4F2] flex items-center justify-center cursor-pointer"
          aria-label="Tutup"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
      <div className="px-6 pb-6 space-y-4">{children}</div>
    </div>
  </div>
);

function statusTone(status: string): 'green' | 'amber' | 'red' | 'blue' | 'slate' {
  if (['TERVERIFIKASI', 'SELESAI', 'TERPENUHI', 'TERSALURKAN', 'DITERIMA'].includes(status)) return 'green';
  if (['DITOLAK', 'GAGAL', 'DIBATALKAN', 'DITANGGUHKAN'].includes(status)) return 'red';
  if (['PERLU_REVISI', 'MENUNGGU_PERSETUJUAN_ONGKIR', 'MENUNGGU_PERSETUJUAN_ULANG'].includes(status)) return 'amber';
  if (['DIAJUKAN', 'MENUNGGU_VERIFIKASI', 'MENUNGGU_RINCIAN'].includes(status)) return 'blue';
  return 'slate';
}

function useRunner(setNotice: (n: Notice) => void) {
  const [busy, setBusy] = useState(false);
  const run = useCallback(
    async (fn: () => Promise<unknown>, okText?: string) => {
      setBusy(true);
      try {
        await fn();
        if (okText) setNotice({ tone: 'ok', text: okText });
        return true;
      } catch (e) {
        setNotice({ tone: 'err', text: errorText(e) });
        return false;
      } finally {
        setBusy(false);
      }
    },
    [setNotice],
  );
  return { busy, run };
}

/* ======================================================================
 * Panel subjek verifikasi (dipakai untuk Akun, Hibah, Pengajuan)
 * ==================================================================== */

const DATA_HIDDEN_KEYS = new Set(['id', 'version', 'lat', 'lng', 'categoryOther']);

/** Label manusiawi untuk field data subjek dari BE (GET /admin/subjects/:type/:id). */
const FIELD_LABEL: Record<string, string> = {
  name: 'Nama',
  whatsapp: 'No. WhatsApp',
  district: 'Kecamatan',
  displayName: 'Nama tampilan',
  isAnonymous: 'Mode anonim',
  ktpRequired: 'Wajib KTP',
  ktpIndicator: 'Indikator KTP',
  registeredAt: 'Terdaftar',
  ktpIndicators: 'Indikator risiko',
  categoryCode: 'Kategori',
  addressLine: 'Alamat',
  description: 'Deskripsi',
  primaryCp: 'CP Utama',
  duplicateCandidates: 'Kemungkinan duplikat',
  role: 'Peran CP',
  positionTitle: 'Jabatan',
  organization: 'Organisasi',
  otherActiveMemberships: 'Keanggotaan aktif lain',
  item: 'Barang',
  qtyRequested: 'Jumlah diminta',
  qtyFulfilled: 'Jumlah terpenuhi',
  beneficiaries: 'Penerima manfaat',
  vulnerableCount: 'Penerima rentan',
  vulnerableCountVerified: 'Rentan (kalibrasi)',
  urgency: 'Urgensi',
  urgencyVerified: 'Urgensi (kalibrasi)',
  reasonText: 'Alasan',
  firstVerifiedAt: 'Pertama diverifikasi',
  kind: 'Jenis',
  qtyTotal: 'Jumlah total',
  condition: 'Kondisi',
  isHalal: 'Halal',
  isSealed: 'Tersegel',
  bestBefore: 'Layak konsumsi s/d',
  pickup: 'Lokasi ambil',
  readyFrom: 'Siap mulai',
  readyUntil: 'Siap sampai',
  preferredMethod: 'Metode kirim',
};

/** Field yang ditampilkan selebar kartu. */
const WIDE_FIELDS = new Set(['reasonText', 'description', 'addressLine', 'duplicateCandidates', 'ktpIndicators']);

const ENUM_LABEL: Record<string, string> = {
  PRIMARY: 'CP Utama',
  OPERATIONAL: 'CP Operasional',
  METODE_1: 'Donatur kirim sendiri',
  METODE_2: 'ASA KITA atur kurir',
  BARANG: 'Barang',
  MAKANAN: 'Makanan',
  BARU: 'Baru',
  LAYAK_PAKAI: 'Layak pakai',
  ...URGENCY_LABEL,
  ...SUBJECT_STATUS_LABEL,
};

function renderValue(v: unknown, key?: string): string {
  if (v === null || v === undefined || v === '') return '–';
  if (typeof v === 'boolean') return v ? 'Ya' : 'Tidak';
  if (Array.isArray(v))
    return v.length === 0
      ? key === 'duplicateCandidates'
        ? 'Tidak ditemukan'
        : '–'
      : v.map((x) => renderValue(x)).join(', ');
  if (typeof v === 'object') {
    const o = v as Record<string, unknown>;
    if (key === 'ktpIndicators')
      return `${o.b_openAbuseReports ?? 0} laporan penyalahgunaan terbuka • ${o.c_rejectedDonations ?? 0} hibah pernah ditolak`;
    if (key === 'pickup') return String(o.districtName ?? o.districtId ?? '–');
    if (key === 'item') return [o.name, o.unit ? `(${o.unit})` : ''].filter(Boolean).join(' ');
    if (key === 'organization' || key === 'primaryCp')
      return [o.name, o.status ? `— ${ENUM_LABEL[String(o.status)] ?? o.status}` : ''].filter(Boolean).join(' ');
    if ('name' in o) return String(o.name);
    return Object.entries(o)
      .map(([k, x]) => `${k}: ${renderValue(x)}`)
      .join(' • ');
  }
  const str = String(v);
  if (/^\d{4}-\d{2}-\d{2}T/.test(str)) return fmtDateTime(str);
  if (/^\d{4}-\d{2}-\d{2}$/.test(str))
    return new Date(str).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  if (ENUM_LABEL[str]) return ENUM_LABEL[str];
  if (/^[A-Z][A-Z0-9_]+$/.test(str)) return str.charAt(0) + str.slice(1).toLowerCase().replace(/_/g, ' ');
  return str.replace(/^DEV-/, '');
}

const SubjectPanel: React.FC<{
  type: QueueType;
  id: string;
  onDecided: () => void;
}> = ({ type, id, onDecided }) => {
  const [notice, setNotice] = useState<Notice>(null);
  const { busy, run } = useRunner(setNotice);
  const [detail, setDetail] = useState<AdminSubjectDetailDto | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, CheckResult | null>>({});
  const [decision, setDecision] = useState<'TERVERIFIKASI' | 'PERLU_REVISI' | 'DITOLAK'>('TERVERIFIKASI');
  const [reasonCode, setReasonCode] = useState('');
  const [reasonText, setReasonText] = useState('');
  // Kalibrasi (khusus PENGAJUAN)
  const [calUrgency, setCalUrgency] = useState('');
  const [calVulnerable, setCalVulnerable] = useState('');
  const [calReason, setCalReason] = useState('');

  const load = useCallback(async () => {
    try {
      const d = await asakitaApi.adminSubject(type, id);
      setDetail(d);
      setResults(Object.fromEntries(d.checklist.map((c) => [c.itemCode, c.result])));
      setLoadErr(null);
    } catch (e) {
      setLoadErr(errorText(e));
    }
  }, [type, id]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loadErr) return <NoticeBar notice={{ tone: 'err', text: loadErr }} onClose={() => setLoadErr(null)} />;
  if (!detail) return <Empty text="Memuat data dari server…" />;

  const isOpen = ['DIAJUKAN', 'MENUNGGU_VERIFIKASI'].includes(detail.status);
  const mandatory = detail.checklist.filter((c) => c.rule === 'WAJIB');
  const allMandatoryPass = mandatory.every((c) => results[c.itemCode] === 'LOLOS');
  const filled = detail.checklist.filter((c) => results[c.itemCode]);
  const needsReason = decision !== 'TERVERIFIKASI';
  const canSubmit =
    isOpen &&
    !busy &&
    (decision === 'TERVERIFIKASI' ? allMandatoryPass : reasonCode !== '' && reasonText.trim().length >= 5);

  const openFile = (fileId: string) =>
    run(async () => {
      const r = await asakitaApi.getFileViewUrl(fileId, 'VERIFIKASI');
      window.open(r.url, '_blank', 'noopener');
    });

  const submit = () =>
    run(async () => {
      if (filled.length > 0) {
        await asakitaApi.adminSaveChecklist(
          type,
          id,
          filled.map((c) => ({
            itemCode: c.itemCode,
            result: results[c.itemCode] as CheckResult,
          })),
        );
      }
      await asakitaApi.adminDecideSubject(type, id, {
        decision,
        reasonCode: needsReason ? reasonCode : undefined,
        reasonText: reasonText.trim() || undefined,
        version: detail.version,
      });
      await load();
      onDecided();
    }, `Keputusan "${decision}" tersimpan dan pengguna sudah diberi tahu.`);

  const calibrate = () =>
    run(async () => {
      await asakitaApi.adminCalibrateAidRequest(id, {
        urgencyVerified: (calUrgency || undefined) as 'MENDESAK' | 'MINGGU_INI' | 'REGULER' | undefined,
        vulnerableCountVerified: calVulnerable === '' ? undefined : Number(calVulnerable),
        reason: calReason.trim(),
        version: detail.version,
      });
      setCalReason('');
      await load();
    }, 'Kalibrasi tersimpan. Skor dihitung ulang oleh server.');

  const score = (detail.data.score ?? null) as {
    sDisplay?: number | string;
  } | null;

  return (
    <div className="space-y-4">
      <NoticeBar notice={notice} onClose={() => setNotice(null)} />

      <Card
        title="Data yang diajukan"
        right={<Badge tone={statusTone(detail.status)}>{SUBJECT_STATUS_LABEL[detail.status] ?? detail.status}</Badge>}
      >
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          {Object.entries(detail.data)
            .filter(([k]) => !DATA_HIDDEN_KEYS.has(k))
            .map(([k, v]) => (
              <div
                key={k}
                className={`min-w-0 rounded-[16px] bg-[#F8FAF9] px-3.5 py-2.5 ${WIDE_FIELDS.has(k) ? 'sm:col-span-2' : ''}`}
              >
                <dt className="text-[10.5px] text-[#65736C]">{FIELD_LABEL[k] ?? k}</dt>
                <dd className="mt-0.5 text-[12.5px] font-semibold text-[#182B23] break-words leading-relaxed">
                  {renderValue(v, k)}
                </dd>
              </div>
            ))}
        </dl>
        {type === 'PENGAJUAN' && (
          <p className="mt-3 text-[11.5px] text-[#284D71] bg-[#EAF2FB] rounded-[16px] p-3 leading-relaxed">
            Skor prioritas S dihitung otomatis oleh server saat pengajuan diverifikasi
            {score?.sDisplay !== undefined ? ` (saat ini: ${score.sDisplay})` : ''}. Admin tidak menilai skor secara
            manual; bila urgensi atau jumlah rentan tidak sesuai bukti, gunakan Kalibrasi di bawah.
          </p>
        )}
      </Card>

      <Card title="Berkas" subtitle="Setiap pembukaan berkas tercatat di audit log dengan tujuan VERIFIKASI.">
        {detail.files.length === 0 ? (
          <Empty text="Tidak ada berkas terlampir." />
        ) : (
          <ul className="space-y-2">
            {detail.files.map((f) => (
              <li key={f.id} className="flex items-center justify-between text-xs bg-[#F8FAF9] rounded-lg px-3 py-2">
                <span className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#0B6E3D]" />
                  <b>{f.kind}</b> <span className="text-[#65736C]">{f.contentType}</span>
                  {f.sensitivity && <Badge tone="amber">{f.sensitivity}</Badge>}
                </span>
                <Btn variant="ghost" disabled={busy} onClick={() => void openFile(f.id)}>
                  Lihat
                </Btn>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card
        title="Daftar periksa"
        subtitle="Isi setiap butir sesuai hasil pemeriksaan Anda. Untuk Terverifikasi, semua butir WAJIB harus LOLOS."
      >
        {detail.checklist.length === 0 ? (
          <Empty text="Tidak ada butir daftar periksa." />
        ) : (
          <ul className="space-y-2">
            {detail.checklist.map((c) => (
              <li
                key={c.itemCode}
                className={`px-3.5 py-2.5 rounded-[16px] flex flex-wrap items-center gap-3 text-xs ${
                  results[c.itemCode] === 'LOLOS'
                    ? 'bg-[#E7F6EC]'
                    : results[c.itemCode] === 'GAGAL'
                      ? 'bg-[#FBEAE7]'
                      : 'bg-[#F8FAF9]'
                }`}
              >
                <div className="flex-1 min-w-[180px]">
                  <div className="font-semibold text-[12.5px]">{c.label}</div>
                  <div className="text-[10.5px] text-[#65736C]">
                    {c.itemCode} · {c.rule.replace(/_/g, ' ').toLowerCase()}
                  </div>
                </div>
                <div className="inline-flex p-1 rounded-full bg-[#F3F4F2] shrink-0">
                  {(['LOLOS', 'GAGAL', 'TIDAK_BERLAKU'] as CheckResult[]).map((r) => (
                    <button
                      key={r}
                      disabled={!isOpen}
                      onClick={() => setResults((p) => ({ ...p, [c.itemCode]: r }))}
                      className={`px-3 py-1.5 rounded-full text-[10.5px] font-bold transition-colors cursor-pointer disabled:cursor-not-allowed ${
                        results[c.itemCode] === r
                          ? r === 'LOLOS'
                            ? 'bg-[#0B6E3D] text-white shadow-sm'
                            : r === 'GAGAL'
                              ? 'bg-[#DC2626] text-white shadow-sm'
                              : 'bg-[#65736C] text-white shadow-sm'
                          : 'text-[#65736C] hover:text-[#182B23]'
                      }`}
                    >
                      {r === 'LOLOS' ? '✓ Lolos' : r === 'GAGAL' ? '✕ Gagal' : 'N/A'}
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {type === 'PENGAJUAN' && ['DIAJUKAN', 'TERVERIFIKASI'].includes(detail.status) && (
        <Card
          title="Kalibrasi (opsional)"
          subtitle="Koreksi urgensi atau jumlah rentan bila tidak didukung bukti. Server menghitung ulang skor S."
        >
          <div className="grid grid-cols-2 gap-3">
            <Field label="Urgensi terverifikasi">
              <select className={inputCls} value={calUrgency} onChange={(e) => setCalUrgency(e.target.value)}>
                <option value="">— tidak diubah —</option>
                {Object.entries(URGENCY_LABEL).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Jumlah rentan terverifikasi">
              <input
                className={inputCls}
                type="number"
                min={0}
                value={calVulnerable}
                onChange={(e) => setCalVulnerable(e.target.value)}
                placeholder="— tidak diubah —"
              />
            </Field>
          </div>
          <div className="mt-3">
            <Field label="Alasan kalibrasi (wajib)">
              <textarea
                className={inputCls}
                rows={2}
                value={calReason}
                onChange={(e) => setCalReason(e.target.value)}
                placeholder="Contoh: hasil konfirmasi telepon, 12 lansia bukan 20."
              />
            </Field>
          </div>
          <div className="mt-3 flex justify-end">
            <Btn
              variant="ghost"
              disabled={busy || calReason.trim().length < 5 || (calUrgency === '' && calVulnerable === '')}
              onClick={() => void calibrate()}
            >
              Simpan kalibrasi
            </Btn>
          </div>
        </Card>
      )}

      {isOpen ? (
        <Card title="Keputusan" subtitle="Pengguna menerima notifikasi berisi keputusan dan alasan Anda.">
          <div className="grid grid-cols-3 gap-2 mb-3">
            {(
              [
                ['TERVERIFIKASI', 'Setujui'],
                ['PERLU_REVISI', 'Minta revisi'],
                ['DITOLAK', 'Tolak'],
              ] as const
            ).map(([v, l]) => (
              <button
                key={v}
                onClick={() => setDecision(v)}
                className={`py-2 rounded-lg text-xs font-bold border cursor-pointer ${
                  decision === v
                    ? v === 'TERVERIFIKASI'
                      ? 'bg-[#0B6E3D] text-white border-[#0B6E3D]'
                      : v === 'PERLU_REVISI'
                        ? 'bg-[#B45309] text-white border-[#B45309]'
                        : 'bg-[#B91C1C] text-white border-[#B91C1C]'
                    : 'bg-white border-[#DCE3DF]'
                }`}
              >
                {l}
              </button>
            ))}
          </div>
          {needsReason && (
            <div className="space-y-3">
              <Field label="Alasan (wajib)">
                <select className={inputCls} value={reasonCode} onChange={(e) => setReasonCode(e.target.value)}>
                  <option value="">— pilih alasan —</option>
                  {REASON_CODES.map((r) => (
                    <option key={r.code} value={r.code}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          )}
          <div className="mt-3">
            <Field
              label={needsReason ? 'Pesan untuk pengguna (wajib, min. 5 huruf)' : 'Catatan (opsional)'}
              hint="Tulis dengan bahasa yang sopan dan jelas apa yang perlu diperbaiki."
            >
              <textarea
                className={inputCls}
                rows={3}
                value={reasonText}
                onChange={(e) => setReasonText(e.target.value)}
              />
            </Field>
          </div>
          {decision === 'TERVERIFIKASI' && !allMandatoryPass && (
            <p className="mt-2 text-[11px] text-[#B45309]">
              Masih ada butir WAJIB yang belum LOLOS. Lengkapi daftar periksa dulu.
            </p>
          )}
          {type === 'ORGANISASI' && (
            <p className="mt-2 text-[11px] text-[#65736C]">
              Catatan: organisasi baru bisa diverifikasi setelah CP Utama-nya terverifikasi (menu Akun → CP).
            </p>
          )}
          <div className="mt-4 flex justify-end">
            <Btn disabled={!canSubmit} onClick={() => void submit()}>
              Simpan daftar periksa & putuskan
            </Btn>
          </div>
        </Card>
      ) : (
        <Card title="Keputusan">
          <p className="text-xs text-[#65736C]">
            Subjek ini berstatus <b>{SUBJECT_STATUS_LABEL[detail.status] ?? detail.status}</b>, tidak sedang menunggu
            keputusan.
          </p>
        </Card>
      )}

      <Card title="Riwayat">
        {detail.history.length === 0 && detail.decisions.length === 0 ? (
          <Empty text="Belum ada riwayat." />
        ) : (
          <ul className="space-y-1.5 text-xs">
            {detail.decisions.map((d) => (
              <li key={d.id} className="flex gap-2">
                <span className="text-[#65736C] w-28 shrink-0">{fmtDateTime(d.decided_at)}</span>
                <span>
                  Keputusan <b>{d.decision}</b>
                  {d.reason_code ? ` — ${d.reason_code}` : ''}
                </span>
              </li>
            ))}
            {detail.history.map((h, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-[#65736C] w-28 shrink-0">{fmtDateTime(h.at)}</span>
                <span>
                  {h.from_status ?? '∅'} → <b>{h.to_status}</b>{' '}
                  <span className="text-[#65736C]">({h.transition_code})</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
};

/* ======================================================================
 * Antrean verifikasi (tabel) — membuka SubjectPanel di drawer
 * ==================================================================== */

const QUEUE_META: Record<QueueType, { title: string; subtitle: string }> = {
  CP: {
    title: 'Contact Person (CP)',
    subtitle: 'Periksa KTP dan surat penunjukan. Verifikasi CP Utama lebih dulu sebelum organisasinya.',
  },
  ORGANISASI: {
    title: 'Organisasi penerima',
    subtitle: 'Periksa dokumen organisasi, alamat, dan titik lokasi. Butuh CP Utama terverifikasi.',
  },
  DONATUR: {
    title: 'Donatur',
    subtitle: 'Periksa nama dan nomor WA. KTP hanya bila ada indikator risiko.',
  },
  HIBAH: {
    title: 'Hibah masuk',
    subtitle: 'Periksa foto, kondisi, dan (untuk makanan) halal, tersegel, serta batas layak konsumsi.',
  },
  PENGAJUAN: {
    title: 'Pengajuan kebutuhan',
    subtitle: 'Periksa kewajaran jumlah, urgensi, dan alasan. Skor S dihitung otomatis setelah disetujui.',
  },
};

const QUEUE_TONE: Record<QueueType, { bg: string; fg: string; tag: string }> = {
  CP: { bg: 'bg-[#EAF2FB]', fg: 'text-[#284D71]', tag: 'CP' },
  ORGANISASI: { bg: 'bg-[#E7F6EC]', fg: 'text-[#0B6E3D]', tag: 'Organisasi' },
  DONATUR: { bg: 'bg-[#FBEAE7]', fg: 'text-[#A32B2B]', tag: 'Donatur' },
  HIBAH: { bg: 'bg-[#FBF6E3]', fg: 'text-[#805D20]', tag: 'Hibah' },
  PENGAJUAN: { bg: 'bg-[#F3EEFA]', fg: 'text-[#5B3F8C]', tag: 'Pengajuan' },
};

function queueInfo(it: AdminQueueItemDto): string {
  const parts: string[] = [];
  if (it.extra?.role) parts.push(`CP ${it.extra.role === 'PRIMARY' ? 'Utama' : 'Operasional'}`);
  if (it.extra?.urgency) parts.push(URGENCY_LABEL[String(it.extra.urgency)] ?? String(it.extra.urgency));
  if (it.extra?.kind)
    parts.push(
      String(it.extra.kind) === 'MAKANAN'
        ? 'Makanan'
        : String(it.extra.kind) === 'BARANG'
          ? 'Barang'
          : String(it.extra.kind),
    );
  if (it.extra?.bestBefore) parts.push(`layak s/d ${fmtDateTime(String(it.extra.bestBefore))}`);
  if (it.extra?.districtId) parts.push(String(it.extra.districtId).replace(/^DEV-/, '').replace(/_/g, ' '));
  return parts.join(' • ');
}

const QueueList: React.FC<{
  items: (AdminQueueItemDto & { _type: QueueType })[];
  onOpen: (type: QueueType, id: string, label: string) => void;
  showTag?: boolean;
}> = ({ items, onOpen, showTag }) => (
  <ul className="space-y-2.5">
    {items.map((it) => {
      const tone = QUEUE_TONE[it._type];
      return (
        <li key={`${it._type}-${it.id}`}>
          <button
            onClick={() => onOpen(it._type, it.id, it.label)}
            className="group w-full flex items-center gap-4 p-3.5 rounded-[20px] bg-[#F8FAF9] hover:bg-[#E7F6EC] transition-colors text-left cursor-pointer"
          >
            <span
              className={`w-12 h-12 rounded-[16px] ${tone.bg} ${tone.fg} text-[13px] font-bold flex items-center justify-center shrink-0`}
            >
              {initialsOf(it.label)}
            </span>
            <span className="flex-1 min-w-0">
              <span className="flex items-center gap-2 flex-wrap">
                <span className="text-[13.5px] font-bold text-[#182B23] truncate">{it.label}</span>
                {showTag && <Badge tone="slate">{tone.tag}</Badge>}
                {it.slaBreached && <Badge tone="red">Lewat SLA</Badge>}
              </span>
              <span className="block font-mono-code text-[10.5px] text-[#65736C] mt-0.5 truncate">
                #{it.id.slice(0, 8).toUpperCase()} • {timeAgo(it.waitingSince)}
              </span>
              {queueInfo(it) && (
                <span className="block text-[11px] text-[#0B6E3D] mt-0.5 truncate">{queueInfo(it)}</span>
              )}
            </span>
            <span className="hidden sm:flex items-center gap-1 px-4 h-10 rounded-[14px] bg-white group-hover:bg-[#0B6E3D] group-hover:text-white text-[#0B6E3D] text-xs font-semibold transition-colors shrink-0">
              Periksa <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>
        </li>
      );
    })}
  </ul>
);

const QueueTable: React.FC<{
  type: QueueType;
  items: AdminQueueItemDto[] | undefined;
  onOpen: (type: QueueType, id: string, label: string) => void;
}> = ({ type, items, onOpen }) => (
  <Card
    title={`${QUEUE_META[type].title}`}
    subtitle={QUEUE_META[type].subtitle}
    right={<Badge tone={items?.length ? 'amber' : 'green'}>{items?.length ?? 0} menunggu</Badge>}
  >
    {!items ? (
      <Empty text="Memuat…" />
    ) : items.length === 0 ? (
      <Empty done text="Tidak ada yang menunggu. Antrean bersih." />
    ) : (
      <QueueList items={items.map((i) => ({ ...i, _type: type }))} onOpen={onOpen} />
    )}
  </Card>
);

const AccountQueues: React.FC<{
  queues: AdminData['queues'];
  onOpen: (type: QueueType, id: string, label: string) => void;
}> = ({ queues, onOpen }) => {
  const [tab, setTab] = useState<'SEMUA' | 'CP' | 'ORGANISASI' | 'DONATUR'>('SEMUA');
  const types: QueueType[] = ['CP', 'ORGANISASI', 'DONATUR'];
  const loading = types.some((t) => !queues[t]);
  const all = types.flatMap((t) => (queues[t] ?? []).map((i) => ({ ...i, _type: t })));
  const shown = tab === 'SEMUA' ? all : all.filter((i) => i._type === tab);
  shown.sort((x, y) => new Date(x.waitingSince).getTime() - new Date(y.waitingSince).getTime());
  return (
    <Card
      title="Antrean verifikasi"
      subtitle={
        tab === 'SEMUA'
          ? 'Urut dari yang paling lama menunggu. Verifikasi CP Utama sebelum organisasinya.'
          : QUEUE_META[tab].subtitle
      }
      right={
        <PillTabs
          value={tab}
          onChange={(v) => setTab(v as typeof tab)}
          tabs={[
            { id: 'SEMUA', label: 'Semua', count: all.length },
            { id: 'CP', label: 'CP', count: queues.CP?.length ?? 0 },
            {
              id: 'ORGANISASI',
              label: 'Organisasi',
              count: queues.ORGANISASI?.length ?? 0,
            },
            {
              id: 'DONATUR',
              label: 'Donatur',
              count: queues.DONATUR?.length ?? 0,
            },
          ]}
        />
      }
    >
      {loading ? (
        <Empty text="Memuat…" />
      ) : shown.length === 0 ? (
        <Empty done text="Tidak ada akun yang menunggu verifikasi." />
      ) : (
        <QueueList items={shown} onOpen={onOpen} showTag={tab === 'SEMUA'} />
      )}
    </Card>
  );
};

/* ======================================================================
 * Tahap 4 — Matching
 * ==================================================================== */

const MatchingStage: React.FC<{
  queue: AdminMatchQueueItemDto[] | undefined;
  onChanged: () => void;
}> = ({ queue, onChanged }) => {
  const [notice, setNotice] = useState<Notice>(null);
  const { busy, run } = useRunner(setNotice);
  const [runResult, setRunResult] = useState<CandidateRunResultDto | null>(null);
  const [donation, setDonation] = useState<AdminMatchQueueItemDto | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const [checks, setChecks] = useState<Record<string, CheckResult | null>>({});
  const [selectionReason, setSelectionReason] = useState('');
  const [pending, setPending] = useState<AdminMatchRowDto[] | null>(null);
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const loadPending = useCallback(() => {
    asakitaApi
      .adminMatches('DICOCOKKAN')
      .then(setPending)
      .catch((e) => {
        setPending([]);
        setNotice({ tone: 'err', text: `Daftar matching gagal dimuat: ${errorText(e)}` });
      });
  }, []);
  useEffect(() => {
    loadPending();
  }, [loadPending, queue]);

  const cancelMatch = (m: AdminMatchRowDto) =>
    run(async () => {
      await asakitaApi.adminCancelMatch(m.matchId, cancelReason.trim());
      setCancelId(null);
      setCancelReason('');
      loadPending();
      onChanged();
    }, 'Matching dibatalkan. Hibah kembali ke antrean matching dan pengajuan kembali terverifikasi.');

  const findCandidates = (d: AdminMatchQueueItemDto) =>
    run(async () => {
      const r = await asakitaApi.adminCreateCandidateRun(d.donationId);
      setDonation(d);
      setRunResult(r);
      const rec = r.candidates.find((c) => c.recommended) ?? r.candidates[0];
      setPick(rec?.aidRequestId ?? null);
      setChecks({
        'CK-MAT-05': null,
        'CK-MAT-06': d.kind === 'MAKANAN' ? null : 'TIDAK_BERLAKU',
      });
      setSelectionReason('');
    });

  const chosen = runResult?.candidates.find((c) => c.aidRequestId === pick);
  const needsReason = chosen ? !chosen.recommended : false;
  const allChecked = MATCH_CHECKLIST.every((c) => checks[c.itemCode]);
  const canCreate = !!chosen && allChecked && (!needsReason || selectionReason.trim().length >= 10) && !busy;

  const create = () =>
    run(async () => {
      if (!runResult || !chosen || !donation) return;
      await asakitaApi.adminCreateMatch({
        candidateRunId: runResult.candidateRunId,
        donationId: donation.donationId,
        aidRequestId: chosen.aidRequestId,
        selectionReason: needsReason ? selectionReason.trim() : undefined,
        checklist: MATCH_CHECKLIST.map((c) => ({
          itemCode: c.itemCode,
          result: checks[c.itemCode] as CheckResult,
        })),
      });
      setRunResult(null);
      setDonation(null);
      onChanged();
      loadPending();
    }, 'Matching dibuat. Donatur diberi tahu dan punya batas waktu untuk menyetujui.');

  return (
    <div className="space-y-4">
      <NoticeBar notice={notice} onClose={() => setNotice(null)} />
      <Card
        title={`Hibah siap dicocokkan · ${queue?.length ?? 0}`}
        subtitle="Hibah yang sudah terverifikasi dan belum punya pasangan. Klik Cari kandidat untuk menghitung skor pengajuan yang cocok."
      >
        {!queue ? (
          <Empty text="Memuat…" />
        ) : queue.length === 0 ? (
          <Empty text="Belum ada hibah terverifikasi yang menunggu. Verifikasi hibah di tahap 2." />
        ) : (
          <ul className="space-y-2.5">
            {queue.map((d) => {
              const selected = donation?.donationId === d.donationId;
              return (
                <li
                  key={d.donationId}
                  className={`flex flex-wrap items-center gap-4 p-3.5 rounded-[20px] transition-colors ${
                    selected ? 'bg-[#E7F6EC] ring-2 ring-[#0B6E3D]/25' : 'bg-[#F8FAF9]'
                  }`}
                >
                  <span
                    className={`w-12 h-12 rounded-[16px] flex items-center justify-center shrink-0 ${
                      d.kind === 'MAKANAN' ? 'bg-[#FBF6E3] text-[#805D20]' : 'bg-white text-[#0B6E3D]'
                    }`}
                  >
                    <Package className="w-5 h-5" />
                  </span>
                  <div className="flex-1 min-w-[180px]">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[13.5px] font-bold">{d.item}</span>
                      <Badge tone={d.kind === 'MAKANAN' ? 'amber' : 'slate'}>
                        {d.kind === 'MAKANAN' ? 'Makanan' : 'Barang'}
                      </Badge>
                    </div>
                    <p className="text-[11.5px] text-[#65736C] mt-0.5">
                      {d.qtyAvailable} tersedia • {d.district.replace(/^DEV-/, '')} •{' '}
                      {d.preferredMethod === 'METODE_1' ? 'Donatur kirim sendiri' : 'ASA KITA atur kurir'}
                    </p>
                    {d.bestBefore && (
                      <p className="text-[11px] font-semibold text-[#B45309] mt-0.5">
                        Layak s/d {fmtDateTime(d.bestBefore)}
                      </p>
                    )}
                  </div>
                  <Btn disabled={busy} onClick={() => void findCandidates(d)}>
                    <GitCompare className="w-3.5 h-3.5" /> {selected ? 'Cari ulang' : 'Cari kandidat'}
                  </Btn>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card
        title={`Menunggu jawaban donatur · ${pending?.length ?? 0}`}
        subtitle="Matching yang sudah dikirim tetapi belum disetujui donatur. Selama belum disetujui, Admin bisa membatalkannya; setelah disetujui, gunakan pembatalan di tahap Pengiriman."
      >
        {!pending ? (
          <Empty text="Memuat…" />
        ) : pending.length === 0 ? (
          <Empty text="Tidak ada matching yang menunggu jawaban donatur." />
        ) : (
          <ul className="space-y-2.5">
            {pending.map((m) => {
              const late = new Date(m.responseDeadline).getTime() < Date.now();
              const open = cancelId === m.matchId;
              return (
                <li key={m.matchId} className="p-3.5 rounded-[20px] bg-[#F8FAF9]">
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex-1 min-w-[200px]">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[13.5px] font-bold">
                          {m.item.name} · {m.qtyAllocated} {m.item.unit}
                        </span>
                        <span className="font-mono-code text-[10.5px] text-[#65736C]">{shortCode('MTCH', m.matchId)}</span>
                      </div>
                      <p className="text-[11.5px] text-[#65736C] mt-0.5">
                        {m.donorLabel ?? 'Donatur'} → {m.organizationName} · {m.districtName}
                      </p>
                      <p className={`text-[11px] mt-0.5 font-semibold ${late ? 'text-[#A32B2B]' : 'text-[#B45309]'}`}>
                        {late ? 'Lewat batas jawab' : 'Batas jawab'} {fmtDateTime(m.responseDeadline)}
                      </p>
                    </div>
                    {!open && (
                      <Btn
                        variant="danger"
                        disabled={busy}
                        onClick={() => {
                          setCancelId(m.matchId);
                          setCancelReason('');
                        }}
                      >
                        Batalkan
                      </Btn>
                    )}
                  </div>
                  {open && (
                    <div className="mt-3 space-y-2.5">
                      <Field label="Alasan pembatalan (wajib, min. 5 huruf)" hint="Tercatat di audit log. Hibah kembali ke antrean dan pengajuan kembali terverifikasi.">
                        <textarea
                          className={inputCls}
                          rows={2}
                          maxLength={500}
                          value={cancelReason}
                          placeholder="Contoh: Organisasi melaporkan kebutuhan sudah terpenuhi pihak lain."
                          onChange={(e) => setCancelReason(e.target.value)}
                        />
                      </Field>
                      <div className="flex justify-end gap-2">
                        <Btn variant="ghost" disabled={busy} onClick={() => setCancelId(null)}>
                          Tidak jadi
                        </Btn>
                        <Btn
                          variant="danger"
                          disabled={busy || cancelReason.trim().length < 5}
                          onClick={() => void cancelMatch(m)}
                        >
                          Ya, batalkan matching
                        </Btn>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {runResult && donation && (
        <Card
          title={`Kandidat untuk ${donation.item}`}
          subtitle={`Skor dihitung server (algoritma ${runResult.algorithmVersion}). Hasil berlaku sampai ${fmtDateTime(
            runResult.validUntil,
          )}; setelah itu cari ulang.`}
        >
          {runResult.candidates.length === 0 ? (
            <Empty text="Tidak ada pengajuan yang lolos filter. Lihat alasan di bawah." />
          ) : (
            <div className="overflow-x-auto -mx-1 px-1">
              <table className="w-full min-w-[600px] text-xs border-separate border-spacing-0">
                <thead className="text-left text-[#65736C]">
                  <tr className="[&>th]:bg-[#F8FAF9] [&>th:first-child]:rounded-l-[12px] [&>th:last-child]:rounded-r-[12px]">
                    <th />
                    <th className="px-3 py-2.5 text-[10.5px] font-bold uppercase tracking-wide">#</th>
                    <th className="px-3 py-2.5 text-[10.5px] font-bold uppercase tracking-wide">Penerima</th>
                    <th className="px-3 py-2.5 text-[10.5px] font-bold uppercase tracking-wide">Jarak</th>
                    <th className="px-3 py-2.5 text-[10.5px] font-bold uppercase tracking-wide">Alokasi</th>
                    <th
                      className="px-3 py-2.5 text-[10.5px] font-bold uppercase tracking-wide"
                      title="U urgensi · K kerentanan · L lama menunggu · P pemerataan"
                    >
                      U / K / L / P
                    </th>
                    <th className="px-3 py-2.5 text-[10.5px] font-bold uppercase tracking-wide">Skor S</th>
                  </tr>
                </thead>
                <tbody>
                  {runResult.candidates.map((c) => (
                    <tr key={c.aidRequestId} className="border-b border-[#F2F5F3] last:border-0 align-top">
                      <td className="px-3 py-3">
                        <input
                          type="radio"
                          name="pick"
                          checked={pick === c.aidRequestId}
                          onChange={() => setPick(c.aidRequestId)}
                        />
                      </td>
                      <td className="px-3 py-3 font-bold">
                        {c.rank} {c.recommended && <Badge tone="green">Rekomendasi</Badge>}
                      </td>
                      <td className="px-3 py-3">
                        {c.organization.category} · {c.organization.districtName}
                        <ul className="mt-1 text-[10.5px] text-[#65736C] list-disc pl-4">
                          {c.explanation.map((e, i) => (
                            <li key={i}>{e}</li>
                          ))}
                        </ul>
                      </td>
                      <td className="px-3 py-3">{c.distanceKm} km</td>
                      <td className="px-3 py-3">{c.allocationQty}</td>
                      <td className="px-3 py-3">
                        {c.score.u} / {c.score.k} / {c.score.l} / {c.score.p}
                      </td>
                      <td className="px-3 py-3 font-extrabold text-[#0B6E3D]">{c.score.sDisplay}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {runResult.excluded.length > 0 && (
            <details className="mt-3 text-xs">
              <summary className="cursor-pointer text-[#65736C]">
                {runResult.excluded.length} pengajuan tidak lolos filter
              </summary>
              <ul className="mt-2 space-y-1">
                {runResult.excluded.map((x) => (
                  <li key={x.aidRequestId} className="text-[#65736C]">
                    {x.aidRequestId.slice(0, 8)}… ({x.distanceKm} km): {x.failedFilters.join(', ')}
                  </li>
                ))}
              </ul>
            </details>
          )}

          {chosen && (
            <div className="mt-5 border-t border-[#EEF2EF] pt-4 space-y-3">
              <h4 className="text-xs font-extrabold">Daftar periksa matching (CK-MAT)</h4>
              <ul className="space-y-2">
                {MATCH_CHECKLIST.map((c) => (
                  <li
                    key={c.itemCode}
                    className={`px-3.5 py-2.5 rounded-[16px] flex flex-wrap items-center gap-3 text-xs ${
                      checks[c.itemCode] === 'LOLOS'
                        ? 'bg-[#E7F6EC]'
                        : checks[c.itemCode] === 'GAGAL'
                          ? 'bg-[#FBEAE7]'
                          : 'bg-[#F8FAF9]'
                    }`}
                  >
                    <div className="flex-1 min-w-[180px]">
                      <div className="font-semibold text-[12.5px]">{c.label}</div>
                      <div className="text-[10.5px] text-[#65736C]">{c.itemCode}</div>
                    </div>
                    <div className="inline-flex p-1 rounded-full bg-white shrink-0">
                      {(['LOLOS', 'GAGAL', 'TIDAK_BERLAKU'] as CheckResult[]).map((r) => (
                        <button
                          key={r}
                          onClick={() => setChecks((p) => ({ ...p, [c.itemCode]: r }))}
                          className={`px-3 py-1.5 rounded-full text-[10.5px] font-bold transition-colors cursor-pointer ${
                            checks[c.itemCode] === r
                              ? r === 'LOLOS'
                                ? 'bg-[#0B6E3D] text-white shadow-sm'
                                : r === 'GAGAL'
                                  ? 'bg-[#DC2626] text-white shadow-sm'
                                  : 'bg-[#65736C] text-white shadow-sm'
                              : 'text-[#65736C] hover:text-[#182B23]'
                          }`}
                        >
                          {r === 'LOLOS' ? '✓ Lolos' : r === 'GAGAL' ? '✕ Gagal' : 'N/A'}
                        </button>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
              {needsReason && (
                <Field label="Alasan memilih kandidat yang bukan rekomendasi (wajib, min. 10 huruf)">
                  <textarea
                    className={inputCls}
                    rows={2}
                    value={selectionReason}
                    onChange={(e) => setSelectionReason(e.target.value)}
                  />
                </Field>
              )}
              <div className="flex justify-end">
                <Btn disabled={!canCreate} onClick={() => void create()}>
                  Buat matching
                </Btn>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
};

/* ======================================================================
 * Tahap 5 — Pengiriman
 * ==================================================================== */

const SHIPMENT_FILTERS: {
  id: string;
  label: string;
  statuses: string[] | null;
}[] = [
  { id: 'aksi', label: 'Perlu tindakan Admin', statuses: [] },
  { id: 'tunggu', label: 'Menunggu pihak lain', statuses: [] },
  { id: 'semua', label: 'Semua', statuses: null },
  {
    id: 'tuntas',
    label: 'Selesai / gagal',
    statuses: ['SELESAI', 'GAGAL', 'DIBATALKAN'],
  },
];

function adminMustAct(s: { status: string; method: string }): boolean {
  if (s.status === 'DITERIMA') return true;
  if (s.method === 'METODE_2' && ['MENUNGGU_RINCIAN', 'SIAP_DIKIRIM', 'KURIR_DIPESAN'].includes(s.status)) return true;
  return false;
}

const ShipmentTimeline: React.FC<{ status: string }> = ({ status }) => {
  const steps = ['MENUNGGU_RINCIAN', 'MENUNGGU_PERSETUJUAN_ONGKIR', 'SIAP_DIKIRIM', 'DIKIRIM', 'DITERIMA', 'SELESAI'];
  const norm =
    status === 'MENUNGGU_PERSETUJUAN_ULANG'
      ? 'MENUNGGU_PERSETUJUAN_ONGKIR'
      : status === 'KURIR_DIPESAN'
        ? 'SIAP_DIKIRIM'
        : status;
  const idx = steps.indexOf(norm);
  return (
    <ol className="flex items-center gap-1 text-[10px] font-bold">
      {steps.map((s, i) => (
        <li key={s} className="flex-1">
          <div className={`h-1.5 rounded-full ${idx >= 0 && i <= idx ? 'bg-[#0B6E3D]' : 'bg-[#ECEFEA]'}`} />
          <div className={`mt-1 ${i === idx ? 'text-[#0B6E3D]' : 'text-[#8A9A90]'}`}>
            {['Rincian', 'Ongkir', 'Siap kirim', 'Dikirim', 'Diterima', 'Selesai'][i]}
          </div>
        </li>
      ))}
    </ol>
  );
};

const PROOF_LABEL: Record<string, string> = { BUKTI_KIRIM: 'Bukti kirim', BUKTI_TERIMA: 'Bukti terima' };

/** FR-048: Admin memeriksa foto bukti dan bisa meminta pengunggahnya mengunggah ulang. */
const ProofCard: React.FC<{
  shipment: ShipmentViewDto;
  busy: boolean;
  run: ReturnType<typeof useRunner>['run'];
  onChanged: () => Promise<void> | void;
}> = ({ shipment, busy, run, onChanged }) => {
  const [askId, setAskId] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [replaceFile, setReplaceFile] = useState<Record<string, File | null>>({});
  const proofs = shipment.proofs ?? [];
  const replacedIds = new Set(proofs.map((p) => p.replacedByFileId).filter(Boolean));
  const pendingCount = proofs.filter((p) => p.reuploadRequestedAt && !p.replacedAt).length;
  return (
    <Card
      title={`Bukti foto · ${proofs.filter((p) => !p.replacedAt).length}`}
      right={pendingCount > 0 ? <Badge tone="amber">{pendingCount} menunggu foto baru</Badge> : undefined}
      subtitle="Setiap pembukaan berkas tercatat di audit log dengan tujuan PENGIRIMAN. Bila foto buram, memperlihatkan wajah, atau tidak sesuai, minta pengunggahnya mengunggah ulang."
    >
      {proofs.length === 0 ? (
        <Empty text="Belum ada bukti foto untuk pengiriman ini." />
      ) : (
        <ul className="space-y-2">
          {proofs.map((f) => (
            <li key={f.fileId} className="rounded-[16px] bg-[#F8FAF9] px-3.5 py-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <FileText className="w-4 h-4 text-[#0B6E3D]" />
                <b>{PROOF_LABEL[f.kind] ?? f.kind}</b>
                <span className="text-[#65736C]">diunggah {fmtDateTime(f.uploadedAt)}</span>
                {f.status !== 'AKTIF' && <Badge tone="slate">{f.status}</Badge>}
                {replacedIds.has(f.fileId) && <Badge tone="green">Pengganti</Badge>}
                {f.replacedAt ? (
                  <Badge tone="slate">Sudah diganti {fmtDateTime(f.replacedAt)}</Badge>
                ) : f.reuploadRequestedAt ? (
                  <Badge tone="amber">Menunggu foto baru</Badge>
                ) : null}
                <span className="flex-1" />
                <Btn
                  variant="ghost"
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      const r = await asakitaApi.getFileViewUrl(f.fileId, 'PENGIRIMAN');
                      window.open(r.url, '_blank', 'noopener');
                    })
                  }
                >
                  Lihat
                </Btn>
                {askId !== f.fileId && !f.replacedAt && !f.reuploadRequestedAt && (
                  <Btn
                    variant="danger"
                    disabled={busy}
                    onClick={() => {
                      setAskId(f.fileId);
                      setReason('');
                    }}
                  >
                    Minta unggah ulang
                  </Btn>
                )}
              </div>
              {f.reuploadRequestedAt && !f.replacedAt && (
                <div className="mt-2 text-[11px] text-[#805D20] leading-relaxed">
                  Diminta {fmtDateTime(f.reuploadRequestedAt)}
                  {f.reuploadReason ? ` · “${f.reuploadReason}”` : ''}
                  {' — '}
                  {f.kind === 'BUKTI_TERIMA'
                    ? 'CP penerima mengganti fotonya dari layar Lacak Status.'
                    : shipment.method === 'METODE_1'
                      ? 'Donatur mengganti fotonya dari layar Pengiriman Hibah.'
                      : 'Foto ini diunggah Admin; pengunggahnya bisa menggantinya di bawah.'}
                </div>
              )}
              {f.reuploadRequestedAt && !f.replacedAt && f.kind === 'BUKTI_KIRIM' && shipment.method === 'METODE_2' && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <input
                    type="file"
                    accept="image/jpeg,image/png"
                    className="text-xs"
                    onChange={(e) => setReplaceFile((p) => ({ ...p, [f.fileId]: e.target.files?.[0] ?? null }))}
                  />
                  <Btn
                    disabled={busy || !replaceFile[f.fileId]}
                    onClick={() =>
                      void run(async () => {
                        const file = replaceFile[f.fileId];
                        if (!file) return;
                        const up = await uploadFileTwoStep({
                          file,
                          contentType: file.type === 'image/png' ? 'image/png' : 'image/jpeg',
                          kind: 'BUKTI_KIRIM',
                          subjectType: 'PENGIRIMAN',
                          subjectId: shipment.id,
                        });
                        await asakitaApi.replaceProof(shipment.id, f.fileId, up.fileId);
                        await onChanged();
                      }, 'Foto bukti kirim diganti. Foto lama tetap tersimpan untuk audit.')
                    }
                  >
                    Ganti foto
                  </Btn>
                </div>
              )}
              {askId === f.fileId && (
                <div className="mt-3 space-y-2.5">
                  <Field label="Alasan (dikirim ke pengunggah lewat WhatsApp, min. 5 huruf)">
                    <textarea
                      className={inputCls}
                      rows={2}
                      maxLength={300}
                      value={reason}
                      placeholder="Contoh: Foto memperlihatkan wajah penerima; mohon unggah ulang tanpa wajah."
                      onChange={(e) => setReason(e.target.value)}
                    />
                  </Field>
                  <div className="flex justify-end gap-2">
                    <Btn variant="ghost" disabled={busy} onClick={() => setAskId(null)}>
                      Tidak jadi
                    </Btn>
                    <Btn
                      disabled={busy || reason.trim().length < 5}
                      onClick={() =>
                        void run(async () => {
                          await asakitaApi.adminReuploadRequest(shipment.id, f.fileId, reason.trim());
                          setAskId(null);
                          await onChanged();
                        }, 'Permintaan unggah ulang terkirim ke pengunggah bukti lewat WhatsApp.')
                      }
                    >
                      Kirim permintaan
                    </Btn>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
};

const ShipmentPanel: React.FC<{ id: string; onChanged: () => void }> = ({ id, onChanged }) => {
  const [notice, setNotice] = useState<Notice>(null);
  const { busy, run } = useRunner(setNotice);
  const [s, setS] = useState<ShipmentViewDto | null>(null);
  const [couriers, setCouriers] = useState<CourierServiceDto[]>([]);
  // Metode 2
  const [m2, setM2] = useState({
    courierServiceId: '',
    estimatedFee: '',
    paymentMode: 'BAYAR_DI_TUJUAN',
    pickupSchedule: '',
    feeBreakdown: '',
  });
  // Booking
  const [bk, setBk] = useState({
    bookingRef: '',
    courierName: '',
    courierContact: '',
    actualFee: '',
    trackingNo: '',
  });
  const [proof, setProof] = useState<File | null>(null);
  const [ck05, setCk05] = useState<'LOLOS' | 'GAGAL' | ''>('');
  const [note, setNote] = useState('');
  const [failReason, setFailReason] = useState('');
  const [itemStillAvailable, setItemStillAvailable] = useState(true);

  const load = useCallback(async () => {
    try {
      setS(await asakitaApi.getShipment(id));
    } catch (e) {
      setNotice({ tone: 'err', text: errorText(e) });
    }
  }, [id]);

  useEffect(() => {
    void load();
    asakitaApi
      .getCourierServices()
      .then(setCouriers)
      .catch(() => setCouriers([]));
  }, [load]);

  if (!s) return <NoticeBar notice={notice ?? { tone: 'ok', text: 'Memuat…' }} onClose={() => setNotice(null)} />;

  const meta = SHIPMENT_STATUS[s.status] ?? {
    label: s.status,
    waitingFor: 'SELESAI',
    hint: '',
  };
  const after = async () => {
    await load();
    onChanged();
  };
  const m2Courier = couriers.find((c) => c.id === m2.courierServiceId);

  return (
    <div className="space-y-4">
      <NoticeBar notice={notice} onClose={() => setNotice(null)} />
      <Card
        title={`${s.item.name} · ${s.item.qtyAllocated} ${s.item.unit}`}
        subtitle={`${s.method === 'METODE_1' ? 'Metode 1 — Donatur mengirim sendiri' : 'Metode 2 — ASA KITA mengatur kurir'}`}
        right={<Badge tone={statusTone(s.status)}>{meta.label}</Badge>}
      >
        <ShipmentTimeline status={s.status} />
        <div className="mt-4 rounded-[18px] bg-[#E7F6EC] p-3.5 text-xs">
          <div className="font-extrabold text-[#0B6E3D]">{WAITING_LABEL[meta.waitingFor]}</div>
          <div className="text-[#3C4A43] mt-0.5">{meta.hint}</div>
        </div>
        <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-[16px] bg-[#F8FAF9] px-3.5 py-2.5">
            <dt className="text-[#65736C] text-[10.5px]">Donatur</dt>
            <dd className="mt-0.5 text-[12.5px] font-semibold">{s.donor?.label ?? '-'}</dd>
          </div>
          <div className="rounded-[16px] bg-[#F8FAF9] px-3.5 py-2.5">
            <dt className="text-[#65736C] text-[10.5px]">Penerima</dt>
            <dd className="mt-0.5 text-[12.5px] font-semibold">
              {s.recipient?.organizationName ?? s.recipient?.category} · {s.recipient?.districtName}
            </dd>
          </div>
          <div className="rounded-[16px] bg-[#F8FAF9] px-3.5 py-2.5">
            <dt className="text-[#65736C] text-[10.5px]">Alamat antar</dt>
            <dd className="mt-0.5 text-[12.5px] font-semibold">{s.recipient?.deliveryAddress ?? '-'}</dd>
          </div>
          <div className="rounded-[16px] bg-[#F8FAF9] px-3.5 py-2.5">
            <dt className="text-[#65736C] text-[10.5px]">Ongkir disetujui / aktual</dt>
            <dd className="mt-0.5 text-[12.5px] font-semibold">
              {fmtRupiah(s.approvedFee)} / {fmtRupiah(s.actualFee ?? null)}
            </dd>
          </div>
          <div className="rounded-[16px] bg-[#F8FAF9] px-3.5 py-2.5">
            <dt className="text-[#65736C] text-[10.5px]">Kurir / resi</dt>
            <dd className="mt-0.5 text-[12.5px] font-semibold">
              {s.courier?.name ?? '-'} {s.courier?.trackingNo ? `· ${s.courier.trackingNo}` : ''}
            </dd>
          </div>
          <div className="rounded-[16px] bg-[#F8FAF9] px-3.5 py-2.5">
            <dt className="text-[#65736C] text-[10.5px]">Dikirim / diterima</dt>
            <dd className="mt-0.5 text-[12.5px] font-semibold">
              {fmtDateTime(s.dispatchedAt)} / {fmtDateTime(s.receivedAt)}
            </dd>
          </div>
        </dl>
        {s.pendingQuote && (
          <p className="mt-3 text-xs bg-[#FEF3C7] text-[#92400E] rounded-lg p-2">
            Penawaran ongkir {fmtRupiah(s.pendingQuote.amount)} ({s.pendingQuote.courierService ?? '-'}) menunggu
            persetujuan CP sampai {fmtDateTime(s.pendingQuote.deadline)}.
          </p>
        )}
        {s.receipt && (
          <p className="mt-3 text-xs bg-[#E7F6EC] text-[#0B6E3D] rounded-lg p-2">
            CP mengonfirmasi terima {s.receipt.qtyReceived} {s.item.unit} pada {fmtDateTime(s.receipt.at)} · jumlah{' '}
            {s.receipt.qtyOk ? 'sesuai' : 'TIDAK sesuai'} · barang {s.receipt.fitOk ? 'layak' : 'TIDAK layak'}
            {s.receipt.rating ? ` · rating ${s.receipt.rating}/5` : ''}
          </p>
        )}
      </Card>

      <ProofCard shipment={s} busy={busy} run={run} onChanged={after} />

      {/* ---- Aksi sesuai status ---- */}
      {s.status === 'MENUNGGU_RINCIAN' && s.method === 'METODE_2' && (
        <Card title="Isi rincian Metode 2" subtitle="Penawaran ongkir akan dikirim ke CP untuk disetujui.">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Jasa kurir">
              <select
                className={inputCls}
                value={m2.courierServiceId}
                onChange={(e) => setM2({ ...m2, courierServiceId: e.target.value })}
              >
                <option value="">— pilih —</option>
                {couriers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.supportsCod ? '(bisa bayar di tujuan)' : ''}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Perkiraan ongkir (Rp)" hint="Boleh 0 hanya untuk relawan.">
              <input
                className={inputCls}
                type="number"
                min={0}
                value={m2.estimatedFee}
                onChange={(e) => setM2({ ...m2, estimatedFee: e.target.value })}
              />
            </Field>
            <Field label="Cara bayar">
              <select
                className={inputCls}
                value={m2.paymentMode}
                onChange={(e) => setM2({ ...m2, paymentMode: e.target.value })}
              >
                <option value="BAYAR_DI_TUJUAN" disabled={m2Courier ? !m2Courier.supportsCod : false}>
                  Bayar di tujuan
                </option>
                <option value="DIBAYAR_ORG_SAAT_PESAN">Dibayar organisasi saat pesan</option>
              </select>
            </Field>
            <Field label="Jadwal jemput">
              <input
                className={inputCls}
                type="datetime-local"
                value={m2.pickupSchedule}
                onChange={(e) => setM2({ ...m2, pickupSchedule: e.target.value })}
              />
            </Field>
          </div>
          <div className="mt-3">
            <Field label="Rincian biaya (opsional, min. 10 huruf)">
              <input
                className={inputCls}
                value={m2.feeBreakdown}
                onChange={(e) => setM2({ ...m2, feeBreakdown: e.target.value })}
              />
            </Field>
          </div>
          <div className="mt-3 flex justify-end">
            <Btn
              disabled={busy || !m2.courierServiceId || m2.estimatedFee === '' || !m2.pickupSchedule}
              onClick={() =>
                void run(async () => {
                  await asakitaApi.adminMethod2Details(s.id, {
                    courierServiceId: m2.courierServiceId,
                    estimatedFee: Number(m2.estimatedFee),
                    paymentMode: m2.paymentMode as 'BAYAR_DI_TUJUAN' | 'DIBAYAR_ORG_SAAT_PESAN',
                    pickupSchedule: new Date(m2.pickupSchedule).toISOString(),
                    feeBreakdown: m2.feeBreakdown.trim() || undefined,
                    version: s.version,
                  });
                  await after();
                }, 'Rincian tersimpan. Menunggu CP menyetujui ongkir.')
              }
            >
              Kirim penawaran ke CP
            </Btn>
          </div>
        </Card>
      )}

      {s.status === 'SIAP_DIKIRIM' && s.method === 'METODE_2' && (
        <Card title="Catat pemesanan kurir" subtitle="Pesan kurir secara manual, lalu catat datanya di sini.">
          <div className="grid grid-cols-2 gap-3">
            <Field label="ID pesanan">
              <input
                className={inputCls}
                value={bk.bookingRef}
                onChange={(e) => setBk({ ...bk, bookingRef: e.target.value })}
              />
            </Field>
            <Field label="Nama kurir">
              <input
                className={inputCls}
                value={bk.courierName}
                onChange={(e) => setBk({ ...bk, courierName: e.target.value })}
              />
            </Field>
            <Field label="Kontak kurir" hint="Disimpan terenkripsi.">
              <input
                className={inputCls}
                value={bk.courierContact}
                onChange={(e) => setBk({ ...bk, courierContact: e.target.value })}
              />
            </Field>
            <Field label="Ongkir aktual (Rp)" hint="Bila lebih besar dari yang disetujui, CP diminta menyetujui ulang.">
              <input
                className={inputCls}
                type="number"
                min={0}
                value={bk.actualFee}
                onChange={(e) => setBk({ ...bk, actualFee: e.target.value })}
              />
            </Field>
            <Field label="No. resi (opsional)">
              <input
                className={inputCls}
                value={bk.trackingNo}
                onChange={(e) => setBk({ ...bk, trackingNo: e.target.value })}
              />
            </Field>
          </div>
          <div className="mt-3 flex justify-end">
            <Btn
              disabled={
                busy ||
                bk.bookingRef.length < 2 ||
                bk.courierName.length < 2 ||
                bk.courierContact.length < 6 ||
                bk.actualFee === ''
              }
              onClick={() =>
                void run(async () => {
                  await asakitaApi.adminBooking(s.id, {
                    bookingRef: bk.bookingRef,
                    courierName: bk.courierName,
                    courierContact: bk.courierContact,
                    actualFee: Number(bk.actualFee),
                    trackingNo: bk.trackingNo || undefined,
                  });
                  await after();
                }, 'Pemesanan kurir tercatat.')
              }
            >
              Simpan pemesanan
            </Btn>
          </div>
        </Card>
      )}

      {s.status === 'KURIR_DIPESAN' && (
        <Card title="Tandai sudah dikirim" subtitle="Unggah foto bukti serah terima ke kurir (tanpa wajah).">
          <input
            type="file"
            accept="image/jpeg,image/png"
            onChange={(e) => setProof(e.target.files?.[0] ?? null)}
            className="text-xs"
          />
          <div className="mt-3 flex justify-between">
            <Btn
              variant="danger"
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  await asakitaApi.adminBookingCancel(s.id, 'KURIR_TIDAK_DATANG');
                  await after();
                }, 'Pemesanan dibatalkan. Status kembali Siap dikirim untuk pesan ulang.')
              }
            >
              Kurir tidak datang
            </Btn>
            <Btn
              disabled={busy || !proof}
              onClick={() =>
                void run(async () => {
                  if (!proof) return;
                  const up = await uploadFileTwoStep({
                    file: proof,
                    contentType: proof.type === 'image/png' ? 'image/png' : 'image/jpeg',
                    kind: 'BUKTI_KIRIM',
                    subjectType: 'PENGIRIMAN',
                    subjectId: s.id,
                  });
                  await asakitaApi.dispatchShipment(s.id, [up.fileId], bk.trackingNo || undefined);
                  await after();
                }, 'Ditandai dikirim. CP akan diminta mengonfirmasi penerimaan.')
              }
            >
              Tandai dikirim
            </Btn>
          </div>
        </Card>
      )}

      {s.status === 'DITERIMA' && (
        <Card
          title="Selesaikan transaksi"
          subtitle="Periksa bukti terima dari CP (CK-SHP-05): foto sesuai, tanpa wajah, jumlah tercatat."
        >
          {(s.proofs ?? []).some((p) => p.reuploadRequestedAt && !p.replacedAt) && (
            <p className="mb-3 text-[11.5px] text-[#805D20] bg-[#FBF6E3] rounded-[14px] p-3">
              Masih ada foto yang menunggu diganti (lihat kartu Bukti foto). Sebaiknya tunggu foto pengganti sebelum menyelesaikan.
            </p>
          )}
          <div className="flex gap-2">
            {(['LOLOS', 'GAGAL'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setCk05(r)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                  ck05 === r
                    ? r === 'LOLOS'
                      ? 'bg-[#0B6E3D] text-white'
                      : 'bg-[#B91C1C] text-white'
                    : 'bg-white border-[#DCE3DF]'
                }`}
              >
                Bukti terima {r}
              </button>
            ))}
          </div>
          <div className="mt-3">
            <Field label="Catatan (opsional)">
              <input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
          </div>
          {ck05 === 'GAGAL' && (
            <p className="mt-2 text-[11px] text-[#B45309]">
              Bila bukti tidak sesuai, minta CP mengunggah ulang bukti terima, bukan menyelesaikan transaksi.
            </p>
          )}
          <div className="mt-3 flex justify-end">
            <Btn
              disabled={busy || ck05 !== 'LOLOS'}
              onClick={() =>
                void run(async () => {
                  await asakitaApi.adminCompleteShipment(s.id, 'LOLOS', note.trim() || undefined);
                  await after();
                }, 'Transaksi selesai. Pengajuan dan hibah diperbarui otomatis.')
              }
            >
              Selesaikan
            </Btn>
          </div>
        </Card>
      )}

      {!['SELESAI', 'GAGAL', 'DIBATALKAN', 'DITERIMA'].includes(s.status) && (
        <Card title="Ada kendala?" subtitle="Tandai gagal bila pengiriman tidak bisa dilanjutkan.">
          <div className="grid grid-cols-2 gap-3 items-end">
            <Field label="Kode alasan">
              <select className={inputCls} value={failReason} onChange={(e) => setFailReason(e.target.value)}>
                <option value="">— pilih —</option>
                <option value="KURIR_GAGAL">Kurir gagal mengantar</option>
                <option value="PENERIMA_TIDAK_DAPAT_DIHUBUNGI">Penerima tidak dapat dihubungi</option>
                <option value="BARANG_RUSAK">Barang rusak</option>
                <option value="LAINNYA">Lainnya</option>
              </select>
            </Field>
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={itemStillAvailable}
                onChange={(e) => setItemStillAvailable(e.target.checked)}
              />
              Barang masih ada (hibah bisa dicocokkan ulang)
            </label>
          </div>
          <div className="mt-3 flex justify-end">
            <Btn
              variant="danger"
              disabled={busy || !failReason}
              onClick={() =>
                void run(async () => {
                  await asakitaApi.adminFailShipment(s.id, failReason, itemStillAvailable);
                  await after();
                }, 'Pengiriman ditandai gagal.')
              }
            >
              Tandai gagal
            </Btn>
          </div>
        </Card>
      )}
    </div>
  );
};

const ShipmentStage: React.FC<{
  rows: AdminShipmentRowDto[] | undefined;
  onOpen: (row: AdminShipmentRowDto) => void;
}> = ({ rows, onOpen }) => {
  const [filter, setFilter] = useState('aksi');
  const list = (rows ?? []).filter((r) => {
    if (filter === 'aksi') return adminMustAct(r);
    if (filter === 'tunggu') return !adminMustAct(r) && !['SELESAI', 'GAGAL', 'DIBATALKAN'].includes(r.status);
    const f = SHIPMENT_FILTERS.find((x) => x.id === filter);
    return !f?.statuses || f.statuses.includes(r.status);
  });
  return (
    <Card
      title="Pengiriman"
      subtitle="Setiap pengiriman selalu menunggu satu pihak. Baris oranye = giliran Anda."
      right={
        <PillTabs
          value={filter}
          onChange={setFilter}
          tabs={SHIPMENT_FILTERS.map((f) => ({
            id: f.id,
            label: f.label,
            count: f.id === 'aksi' ? (rows ?? []).filter(adminMustAct).length : undefined,
          }))}
        />
      }
    >
      {!rows ? (
        <Empty text="Memuat…" />
      ) : list.length === 0 ? (
        <Empty done text="Tidak ada pengiriman di filter ini." />
      ) : (
        <ul className="space-y-2.5">
          {list.map((r) => {
            const meta = SHIPMENT_STATUS[r.status];
            const waiting =
              meta?.waitingFor === 'ADMIN_ATAU_DONATUR' ? (r.method === 'METODE_2' ? 'ADMIN' : 'DONATUR') : meta?.waitingFor;
            const mine = waiting === 'ADMIN';
            return (
              <li key={r.id}>
                <button
                  onClick={() => onOpen(r)}
                  className={`group w-full flex flex-wrap items-center gap-4 p-3.5 rounded-[20px] text-left transition-colors cursor-pointer ${
                    mine ? 'bg-[#FFF4EA] hover:bg-[#FFEBD9]' : 'bg-[#F8FAF9] hover:bg-[#E7F6EC]'
                  }`}
                >
                  <span
                    className={`w-12 h-12 rounded-[16px] flex items-center justify-center shrink-0 ${
                      mine ? 'bg-[#F97316] text-white' : 'bg-white text-[#0B6E3D]'
                    }`}
                  >
                    <Truck className="w-5 h-5" />
                  </span>
                  <span className="flex-1 min-w-[180px]">
                    <span className="flex items-center gap-2 flex-wrap">
                      <span className="text-[13.5px] font-bold">
                        {r.item.name} · {r.item.qtyAllocated} {r.item.unit}
                      </span>
                      <Badge tone={statusTone(r.status)}>{meta?.label ?? r.status}</Badge>
                    </span>
                    <span className="block text-[11.5px] text-[#65736C] mt-0.5">
                      ke {r.organizationName} • {r.method === 'METODE_1' ? 'Donatur kirim sendiri' : 'ASA KITA atur kurir'} •
                      diperbarui {timeAgo(r.updatedAt)}
                    </span>
                    <span className={`block text-[11px] font-semibold mt-0.5 ${mine ? 'text-[#C2410C]' : 'text-[#0B6E3D]'}`}>
                      {mine ? '● Giliran Anda' : `Giliran: ${WAITING_LABEL[waiting ?? 'SELESAI']}`}
                    </span>
                  </span>
                  <span
                    className={`hidden sm:flex items-center gap-1 px-4 h-10 rounded-[14px] text-xs font-semibold shrink-0 transition-colors ${
                      mine ? 'bg-[#0B6E3D] text-white' : 'bg-white text-[#0B6E3D] group-hover:bg-[#0B6E3D] group-hover:text-white'
                    }`}
                  >
                    {mine ? 'Tindak lanjuti' : 'Buka'} <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
};

/* ======================================================================
 * Tahap 6 — Banding
 * ==================================================================== */

const AppealStage: React.FC<{
  appeals: AdminAppealItemDto[] | undefined;
  myId?: string;
  onChanged: () => void;
  onOpenSubject: (type: QueueType, id: string, label: string) => void;
}> = ({ appeals, myId, onChanged, onOpenSubject }) => {
  const [notice, setNotice] = useState<Notice>(null);
  const { busy, run } = useRunner(setNotice);
  const [reason, setReason] = useState<Record<string, string>>({});
  const QUEUEABLE = ['DONATUR', 'ORGANISASI', 'CP', 'PENGAJUAN', 'HIBAH'];

  return (
    <div className="space-y-4">
      <NoticeBar notice={notice} onClose={() => setNotice(null)} />
      <Card
        title={`Banding aktif · ${appeals?.length ?? 0}`}
        subtitle="Alur: Ambil untuk ditinjau → baca subjek & keputusan awal → putuskan dengan alasan. Admin yang membuat keputusan awal tidak bisa meninjau bandingnya."
      >
        {!appeals ? (
          <Empty text="Memuat…" />
        ) : appeals.length === 0 ? (
          <Empty done text="Tidak ada banding yang menunggu." />
        ) : (
          <ul className="space-y-3">
            {appeals.map((a) => {
              const mine = a.status === 'DITINJAU' && a.reviewerAdminId === myId;
              return (
                <li key={a.id} className={`rounded-[20px] p-4 ${mine ? 'bg-[#FFF4EA]' : 'bg-[#F8FAF9]'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <span className="w-11 h-11 rounded-[14px] bg-[#F3EEFA] text-[#5B3F8C] flex items-center justify-center shrink-0">
                      <Scale className="w-5 h-5" />
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="text-[13.5px] font-bold">{APPEAL_TYPE_LABEL[a.type] ?? a.type}</div>
                      <div className="text-[11px] text-[#65736C] mt-0.5">
                        Subjek {a.subjectType} · diajukan {fmtDateTime(a.createdAt)}
                        {a.decisionId ? ' · membanding keputusan sebelumnya' : ''}
                      </div>
                    </div>
                    <Badge tone={a.status === 'DITINJAU' ? 'amber' : 'blue'}>
                      {a.status === 'DITINJAU'
                        ? mine
                          ? 'Sedang Anda tinjau'
                          : 'Ditinjau admin lain'
                        : 'Belum diambil'}
                    </Badge>
                  </div>
                  <div className="mt-3 sm:pl-14 flex flex-wrap gap-2">
                    {QUEUEABLE.includes(a.subjectType) && (
                      <Btn
                        variant="ghost"
                        onClick={() =>
                          onOpenSubject(a.subjectType as QueueType, a.subjectId, `Subjek banding (${a.subjectType})`)
                        }
                      >
                        Lihat subjek & keputusan awal
                      </Btn>
                    )}
                    {a.status === 'DIAJUKAN' && (
                      <Btn
                        disabled={busy}
                        onClick={() =>
                          void run(async () => {
                            await asakitaApi.adminClaimAppeal(a.id);
                            onChanged();
                          }, 'Banding diambil. Sekarang Anda peninjaunya.')
                        }
                      >
                        Ambil untuk ditinjau
                      </Btn>
                    )}
                  </div>
                  {mine && (
                    <div className="mt-3 space-y-2">
                      <Field label="Alasan keputusan (wajib, min. 10 huruf) — dikirim ke pengaju">
                        <textarea
                          className={inputCls}
                          rows={2}
                          value={reason[a.id] ?? ''}
                          onChange={(e) => setReason((p) => ({ ...p, [a.id]: e.target.value }))}
                        />
                      </Field>
                      <div className="flex justify-end gap-2">
                        {(['DITOLAK', 'DITERIMA'] as const).map((d) => (
                          <Btn
                            key={d}
                            variant={d === 'DITOLAK' ? 'danger' : 'primary'}
                            disabled={busy || (reason[a.id] ?? '').trim().length < 10}
                            onClick={() =>
                              void run(
                                async () => {
                                  await asakitaApi.adminDecideAppeal(a.id, d, (reason[a.id] ?? '').trim(), a.version);
                                  onChanged();
                                },
                                `Banding ${d === 'DITERIMA' ? 'diterima' : 'ditolak'}.`,
                              )
                            }
                          >
                            {d === 'DITERIMA' ? 'Terima banding' : 'Tolak banding'}
                          </Btn>
                        ))}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
};

/* ======================================================================
 * Konsol utama
 * ==================================================================== */

/* ------------------------------------------------------------ Label audit */

/* ======================================================================
 * Cari & Data — pencarian ID, semua pengajuan, kelola CP organisasi
 * ==================================================================== */

const SEARCH_TYPE: Record<AdminSearchType, { label: string; prefix: string }> = {
  PENGAJUAN: { label: 'Pengajuan', prefix: 'PENG' },
  HIBAH: { label: 'Hibah', prefix: 'HIB' },
  ORGANISASI: { label: 'Organisasi', prefix: 'ORG' },
  MATCHING: { label: 'Matching', prefix: 'MTCH' },
  PENGIRIMAN: { label: 'Pengiriman', prefix: 'KRM' },
  BANDING: { label: 'Banding', prefix: 'BND' },
  CP: { label: 'CP', prefix: 'CP' },
  DONATUR: { label: 'Donatur', prefix: 'DON' },
};

const AID_STATUS_FILTERS = [
  { id: '', label: 'Semua' },
  { id: 'DIAJUKAN', label: 'Diajukan' },
  { id: 'PERLU_REVISI', label: 'Perlu revisi' },
  { id: 'TERVERIFIKASI', label: 'Terverifikasi' },
  { id: 'DALAM_PROSES', label: 'Dalam proses' },
  { id: 'TERPENUHI', label: 'Terpenuhi' },
  { id: 'DITOLAK', label: 'Ditolak' },
  { id: 'DIBATALKAN', label: 'Dibatalkan' },
];

function stLabel(st: string): string {
  return SUBJECT_STATUS_LABEL[st] ?? st.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
}

const DataStage: React.FC<{
  onOpenSubject: (type: QueueType, id: string, label: string) => void;
  onOpenShipment: (id: string, label: string) => void;
  onOpenOrg: (id: string, name: string) => void;
  onGo: (s: Stage) => void;
}> = ({ onOpenSubject, onOpenShipment, onOpenOrg, onGo }) => {
  const [notice, setNotice] = useState<Notice>(null);
  const { busy, run } = useRunner(setNotice);
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<AdminSearchHitDto[] | null>(null);
  const [status, setStatus] = useState('');
  const [rows, setRows] = useState<AdminAidRequestRowDto[] | null>(null);

  useEffect(() => {
    setRows(null);
    asakitaApi
      .adminListAidRequests(status || undefined)
      .then(setRows)
      .catch((e) => {
        setRows([]);
        setNotice({ tone: 'err', text: errorText(e) });
      });
  }, [status]);

  const search = () =>
    run(async () => {
      setHits(await asakitaApi.adminSearch(q.trim()));
    });

  const openHit = (h: AdminSearchHitDto) => {
    if (h.type === 'PENGIRIMAN') return onOpenShipment(h.id, h.label);
    if (h.type === 'MATCHING') return onGo('matching');
    if (h.type === 'BANDING') return onGo('banding');
    return onOpenSubject(h.type, h.id, h.label);
  };

  return (
    <div className="space-y-4">
      <NoticeBar notice={notice} onClose={() => setNotice(null)} />
      <Card
        title="Cari berdasarkan ID"
        subtitle="Ketik kode yang disebut pengguna (mis. #PENG-B0F5 atau B0F5), ID lengkap, atau potongan nama organisasi."
      >
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (q.trim().length >= 3) void search();
          }}
        >
          <input
            className={`${inputCls} flex-1 min-w-[220px]`}
            value={q}
            placeholder="#PENG-B0F5 · B0F5 · Posko Peduli"
            onChange={(e) => setQ(e.target.value)}
            aria-label="Kata kunci pencarian"
          />
          <Btn type="submit" disabled={busy || q.trim().length < 3}>
            <Search className="w-3.5 h-3.5" /> Cari
          </Btn>
        </form>
        {hits && (
          <div className="mt-4">
            {hits.length === 0 ? (
              <Empty text="Tidak ada data yang cocok. Periksa lagi kodenya; kode pendek memakai 4 karakter terakhir ID." />
            ) : (
              <ul className="space-y-2">
                {hits.map((h) => (
                  <li key={`${h.type}-${h.id}`} className="flex flex-wrap items-center gap-3 px-3.5 py-2.5 rounded-[16px] bg-[#F8FAF9] text-xs">
                    <Badge tone="blue">{SEARCH_TYPE[h.type]?.label ?? h.type}</Badge>
                    <span className="font-mono-code text-[10.5px] text-[#65736C]">
                      {shortCode(SEARCH_TYPE[h.type]?.prefix ?? h.type, h.id)}
                    </span>
                    <span className="flex-1 min-w-[160px] font-semibold text-[12.5px]">{h.label}</span>
                    <Badge tone={statusTone(h.status)}>{stLabel(h.status)}</Badge>
                    <span className="text-[10.5px] text-[#65736C]">{fmtDateTime(h.createdAt)}</span>
                    {h.type === 'ORGANISASI' && (
                      <Btn variant="ghost" onClick={() => onOpenOrg(h.id, h.label)}>
                        Kelola CP
                      </Btn>
                    )}
                    <Btn variant="ghost" onClick={() => openHit(h)}>
                      {h.type === 'MATCHING' || h.type === 'BANDING' ? 'Ke tahapnya' : 'Buka'}
                    </Btn>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Card>

      <Card
        title={`Semua pengajuan${rows ? ` · ${rows.length}${rows.length === 50 ? '+' : ''}` : ''}`}
        subtitle="Termasuk yang sudah selesai, ditolak, atau dibatalkan. Klik baris untuk membuka detail. Menampilkan 50 terbaru."
        right={<PillTabs tabs={AID_STATUS_FILTERS} value={status} onChange={setStatus} />}
      >
        {!rows ? (
          <Empty text="Memuat…" />
        ) : rows.length === 0 ? (
          <Empty text="Tidak ada pengajuan dengan status ini." />
        ) : (
          <div className="overflow-x-auto -mx-1 px-1">
            <table className="w-full min-w-[680px] text-xs border-separate border-spacing-0">
              <thead className="text-left text-[#65736C]">
                <tr className="[&>th]:bg-[#F8FAF9] [&>th]:px-3 [&>th]:py-2.5 [&>th]:text-[10.5px] [&>th]:font-bold [&>th]:uppercase [&>th]:tracking-wide [&>th:first-child]:rounded-l-[12px] [&>th:last-child]:rounded-r-[12px]">
                  <th>Kode</th>
                  <th>Kebutuhan</th>
                  <th>Organisasi</th>
                  <th>Urgensi</th>
                  <th>Terpenuhi</th>
                  <th>Status</th>
                  <th>Diajukan</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => onOpenSubject('PENGAJUAN', r.id, `${r.itemName} · ${r.organizationName}`)}
                    className="cursor-pointer hover:bg-[#F8FAF9] [&>td]:px-3 [&>td]:py-3 [&>td]:border-b [&>td]:border-[#F2F5F3]"
                  >
                    <td className="font-mono-code text-[10.5px] text-[#65736C]">{shortCode('PENG', r.id)}</td>
                    <td className="font-semibold">{r.itemName}</td>
                    <td>{r.organizationName}</td>
                    <td>{URGENCY_LABEL[r.urgency] ?? r.urgency}</td>
                    <td>
                      {r.qtyFulfilled}/{r.qtyRequested}
                    </td>
                    <td>
                      <Badge tone={statusTone(r.status)}>{stLabel(r.status)}</Badge>
                    </td>
                    <td className="text-[#65736C]">{fmtDateTime(r.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};

const CP_STATUS_LABEL: Record<string, string> = {
  DIUNDANG: 'Diundang',
  MENUNGGU_VERIFIKASI: 'Menunggu verifikasi',
  PERLU_REVISI: 'Perlu revisi',
  TERVERIFIKASI: 'Terverifikasi',
  DITOLAK: 'Ditolak',
};

/** FR-119: Admin mengalihkan CP Utama bila akun CP Utama tidak aktif lagi. Wajib OTP ulang (step-up). */
const OrgAdminPanel: React.FC<{ orgId: string; onChanged: () => void }> = ({ orgId, onChanged }) => {
  const [notice, setNotice] = useState<Notice>(null);
  const { busy, run } = useRunner(setNotice);
  const [org, setOrg] = useState<AdminOrgMembersDto | null>(null);
  const [target, setTarget] = useState('');
  const [reason, setReason] = useState('');
  const [challenge, setChallenge] = useState<string | null>(null);
  const [otp, setOtp] = useState('');

  const load = useCallback(() => {
    asakitaApi
      .adminOrgMembers(orgId)
      .then(setOrg)
      .catch((e) => setNotice({ tone: 'err', text: errorText(e) }));
  }, [orgId]);
  useEffect(() => {
    load();
  }, [load]);

  if (!org) return <NoticeBar notice={notice ?? { tone: 'ok', text: 'Memuat…' }} onClose={() => setNotice(null)} />;

  const primary = org.members.find((m) => m.role === 'PRIMARY');
  const primaryActive = !!primary && primary.status !== 'DITOLAK' && primary.accountStatus === 'AKTIF';
  const candidates = org.members.filter((m) => m.role === 'OPERATIONAL' && m.status === 'TERVERIFIKASI');
  const canSubmit = !!target && reason.trim().length >= 10 && !busy;

  const transfer = async () => {
    await asakitaApi.adminPrimaryTransfer(org.id, target, reason.trim());
    setChallenge(null);
    setOtp('');
    setTarget('');
    setReason('');
    load();
    onChanged();
  };

  const submit = () =>
    run(async () => {
      try {
        await transfer();
        setNotice({ tone: 'ok', text: 'CP Utama berhasil dialihkan. Tindakan ini tercatat di audit log.' });
      } catch (e) {
        if (e instanceof ApiError && e.code === 'STEP_UP_REQUIRED') {
          const c = await asakitaApi.stepUpRequest();
          setChallenge(c.otpChallengeId);
          setNotice({ tone: 'ok', text: 'Demi keamanan, masukkan kode OTP yang baru dikirim ke WhatsApp Anda.' });
          return;
        }
        throw e;
      }
    });

  const verifyAndTransfer = () =>
    run(async () => {
      if (!challenge) return;
      await asakitaApi.stepUpVerify(challenge, otp.trim());
      await transfer();
    }, 'OTP benar. CP Utama berhasil dialihkan dan tercatat di audit log.');

  return (
    <div className="space-y-4">
      <NoticeBar notice={notice} onClose={() => setNotice(null)} />
      <Card
        title={org.name}
        subtitle={`${org.districtName} · ${shortCode('ORG', org.id)}`}
        right={<Badge tone={statusTone(org.status)}>{stLabel(org.status)}</Badge>}
      >
        <ul className="space-y-2">
          {org.members.map((m) => (
            <li key={m.membershipId} className="flex flex-wrap items-center gap-2 px-3.5 py-2.5 rounded-[16px] bg-[#F8FAF9] text-xs">
              <span className="flex-1 min-w-[160px]">
                <b className="text-[12.5px]">{m.name}</b>
                <span className="block text-[10.5px] text-[#65736C]">
                  {m.role === 'PRIMARY' ? 'CP Utama' : 'CP Operasional'}
                  {m.positionTitle ? ` · ${m.positionTitle}` : ''}
                </span>
              </span>
              <Badge tone={statusTone(m.status)}>{CP_STATUS_LABEL[m.status] ?? m.status}</Badge>
              {m.accountStatus && m.accountStatus !== 'AKTIF' && <Badge tone="red">Akun {stLabel(m.accountStatus).toLowerCase()}</Badge>}
            </li>
          ))}
        </ul>
      </Card>

      <Card
        title="Alihkan CP Utama"
        subtitle="Hanya bila akun CP Utama tidak aktif lagi (dinonaktifkan, dikunci, atau dihapus). Bila CP Utama masih aktif, pengalihan dilakukan CP Utama sendiri dari aplikasinya."
      >
        {primaryActive ? (
          <p className="text-[12px] text-[#284D71] bg-[#EAF2FB] rounded-[16px] p-3.5 leading-relaxed">
            CP Utama ({primary?.name}) masih aktif. Minta beliau mengalihkan peran dari menu Profil → Anggota Organisasi di aplikasinya.
          </p>
        ) : candidates.length === 0 ? (
          <p className="text-[12px] text-[#805D20] bg-[#FBF6E3] rounded-[16px] p-3.5 leading-relaxed">
            Belum ada CP Operasional yang terverifikasi di organisasi ini. Verifikasi CP Operasional dulu di Tahap 1, lalu kembali ke sini.
          </p>
        ) : (
          <div className="space-y-3">
            <Field label="CP Utama baru">
              <select className={inputCls} value={target} onChange={(e) => setTarget(e.target.value)} disabled={!!challenge}>
                <option value="">— pilih CP Operasional terverifikasi —</option>
                {candidates.map((m) => (
                  <option key={m.membershipId} value={m.membershipId}>
                    {m.name}
                    {m.positionTitle ? ` (${m.positionTitle})` : ''}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Alasan (wajib, 10–300 huruf)" hint="Tercatat di audit log.">
              <textarea
                className={inputCls}
                rows={2}
                maxLength={300}
                value={reason}
                disabled={!!challenge}
                placeholder="Contoh: CP Utama sudah tidak aktif karena pindah domisili; dikonfirmasi lewat telepon."
                onChange={(e) => setReason(e.target.value)}
              />
            </Field>
            {challenge ? (
              <div className="flex flex-wrap items-end gap-2">
                <Field label="Kode OTP dari WhatsApp">
                  <input
                    className={`${inputCls} w-40 tracking-[0.3em] font-mono-code`}
                    inputMode="numeric"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 8))}
                  />
                </Field>
                <Btn variant="ghost" disabled={busy} onClick={() => { setChallenge(null); setOtp(''); }}>
                  Batal
                </Btn>
                <Btn disabled={busy || otp.length < 4} onClick={() => void verifyAndTransfer()}>
                  Verifikasi & alihkan
                </Btn>
              </div>
            ) : (
              <div className="flex justify-end">
                <Btn disabled={!canSubmit} onClick={() => void submit()}>
                  Alihkan CP Utama
                </Btn>
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
};

const AUDIT_ACTION_LABEL: Record<string, string> = {
  LOGIN_SUCCESS: 'Berhasil masuk',
  LOGIN_FAILED: 'Gagal masuk',
  STEP_UP_SUCCESS: 'Verifikasi OTP admin berhasil',
  PASSWORD_RESET: 'Kata sandi diatur ulang',
  ACCOUNT_CREATED: 'Akun dibuat',
  ACCOUNT_ACTIVATED: 'Akun diaktifkan',
  ACCOUNT_LOCKED: 'Akun dikunci',
  ACCOUNT_UNLOCKED: 'Akun dibuka kuncinya',
  CONSENT_ACCEPTED: 'Persetujuan UU PDP diterima',
  DONOR_REGISTERED: 'Donatur mendaftar',
  DONOR_IDENTITY_ACCESSED: 'Identitas donatur dibuka admin',
  DONOR_KTP_REQUESTED: 'KTP donatur diminta',
  DONOR_RESUBMITTED: 'Donatur mengirim ulang data',
  ORG_REGISTERED: 'Organisasi mendaftar',
  ORG_SUBMITTED: 'Organisasi mengirim verifikasi',
  ORG_UPDATED: 'Data organisasi diubah',
  CP_SUBMITTED: 'CP mengirim verifikasi',
  CP_INVITED: 'CP diundang',
  CP_INVITATION_ACCEPTED: 'Undangan CP diterima',
  FILE_UPLOADED: 'Berkas diunggah',
  FILE_ACCESSED: 'Berkas dibuka',
  CHECKLIST_RECORDED: 'Daftar periksa disimpan',
  SCORE_CALIBRATED: 'Skor dikalibrasi',
  ITEM_SUBMITTED: 'Hibah diajukan donatur',
  ITEM_MATCHED: 'Hibah dipasangkan',
  ITEM_EXPIRED: 'Hibah kedaluwarsa',
  ITEM_WITHDRAWN: 'Hibah ditarik',
  REQUEST_SUBMITTED: 'Pengajuan dikirim',
  REQUEST_RESUBMITTED: 'Pengajuan dikirim ulang',
  REQUEST_CANCELLED: 'Pengajuan dibatalkan',
  REQUEST_MATCHED: 'Pengajuan dipasangkan',
  CANDIDATES_COMPUTED: 'Kandidat matching dihitung',
  MATCH_CREATED: 'Matching dibuat',
  MATCH_APPROVED: 'Donatur menyetujui matching',
  MATCH_CANCELLED: 'Matching dibatalkan',
  MATCH_FULFILLED: 'Penyaluran tuntas',
  SHIPMENT_CREATED: 'Pengiriman dibuat',
  SHIPMENT_METHOD_CHANGED: 'Metode kirim diubah',
  QUOTE_PROPOSED: 'Ongkir diajukan',
  QUOTE_CANCELLED: 'Ongkir dibatalkan',
  QUOTE_EXPIRED: 'Ongkir kedaluwarsa',
  FEE_DECLARATION_RECORDED: 'Pernyataan ongkir dicatat',
  PROOF_REUPLOAD_REQUESTED: 'Bukti diminta unggah ulang',
  PROOF_REPLACED: 'Bukti foto diganti',
  APPEAL_SUBMITTED: 'Banding diajukan',
  APPEAL_CLAIMED: 'Banding diambil admin',
  AUDIT_INTEGRITY_CHECKED: 'Integritas audit diperiksa',
  CONFIG_CHANGED: 'Konfigurasi diubah',
  FLAG_SET: 'Tanda risiko dipasang',
  FLAG_CLEARED: 'Tanda risiko dicabut',
};

function auditActionLabel(code: string): string {
  if (AUDIT_ACTION_LABEL[code]) return AUDIT_ACTION_LABEL[code];
  const t = code.toLowerCase().replace(/_/g, ' ');
  return t.charAt(0).toUpperCase() + t.slice(1);
}

const ROLE_LABEL: Record<string, string> = {
  ADMIN: 'Admin',
  DONATUR: 'Donatur',
  CP_UTAMA: 'CP Utama',
  CP_OPERASIONAL: 'CP Operasional',
  SISTEM: 'Sistem',
  SYSTEM: 'Sistem',
};

const OBJECT_LABEL: Record<string, string> = {
  AID_REQUEST: 'Pengajuan',
  DONATION: 'Hibah',
  MATCH: 'Matching',
  SHIPMENT: 'Pengiriman',
  ORGANIZATION: 'Organisasi',
  CP_MEMBERSHIP: 'CP',
  DONOR_PROFILE: 'Profil donatur',
  ACCOUNT: 'Akun',
  APPEAL: 'Banding',
  FILE: 'Berkas',
  AUDIT_LOG: 'Audit log',
};

/* ------------------------------------------------------- Panduan per tahap */

const STAGE_GUIDE: Record<
  Stage,
  {
    goal: string;
    steps: string[];
    doneWhen: string;
    next?: { stage: Stage; label: string };
  }
> = {
  ringkasan: {
    goal: 'Melihat apa saja yang menunggu Anda. Admin adalah "penjaga gerbang": setiap akun, hibah, dan pengajuan baru harus Anda periksa dulu sebelum bisa saling dipertemukan.',
    steps: [
      'Mulai dari kartu oranye (ada antrean). Kartu hijau berarti tahap itu sudah bersih.',
      'Urutan kerja: Akun → Hibah → Pengajuan → Matching → Pengiriman → Banding.',
      'Klik "Muat ulang" (ikon panah melingkar) setelah donatur/penerima melakukan sesuatu di aplikasinya.',
    ],
    doneWhen: 'Semua kartu hijau (angka 0).',
    next: { stage: 'akun', label: 'Mulai dari Tahap 1' },
  },
  akun: {
    goal: 'Memastikan organisasi penerima, CP (contact person), dan donatur benar-benar ada dan berkasnya sah.',
    steps: [
      'Klik baris di antrean untuk membuka detail di panel kanan.',
      'Buka setiap berkas dengan tombol "Lihat" (tautan aman, tidak diunduh).',
      'Isi checklist: LOLOS / GAGAL / N/A untuk setiap butir.',
      'Pilih keputusan (Setujui / Minta revisi / Tolak) lalu klik "Simpan daftar periksa & putuskan". Selain Setujui, wajib pilih kode alasan + tulis alasan yang santun.',
      'Penerima baru bisa mengajukan setelah ORGANISASI dan CP-nya sama-sama disetujui.',
    ],
    doneWhen: 'Antrean CP, Organisasi, dan Donatur kosong.',
    next: { stage: 'hibah', label: 'Lanjut ke Tahap 2' },
  },
  hibah: {
    goal: 'Memeriksa barang/makanan yang ditawarkan donatur: layak, sesuai foto, dan (untuk makanan) belum mendekati kedaluwarsa.',
    steps: [
      'Buka hibah, cek foto dan jumlahnya.',
      'Untuk makanan, cek tanggal kedaluwarsa — makanan yang hampir habis masa layaknya diprioritaskan.',
      'Isi checklist lalu Setujui. Hibah yang disetujui otomatis siap dipasangkan di Tahap 4.',
    ],
    doneWhen: 'Antrean hibah kosong.',
    next: { stage: 'pengajuan', label: 'Lanjut ke Tahap 3' },
  },
  pengajuan: {
    goal: 'Memeriksa kebutuhan yang diajukan organisasi: wajar, jujur, dan bahasanya menjaga martabat penerima.',
    steps: [
      'Buka pengajuan, baca alasan dan lampirannya.',
      'Bila urgensi / jumlah rentan kurang tepat, perbaiki lewat kartu "Kalibrasi" → "Simpan kalibrasi"; skor dihitung ulang.',
      'Setujui agar pengajuan masuk ke antrean Matching, atau Minta revisi dengan alasan yang jelas.',
    ],
    doneWhen: 'Antrean pengajuan kosong.',
    next: { stage: 'matching', label: 'Lanjut ke Tahap 4' },
  },
  matching: {
    goal: 'Mempertemukan hibah yang sudah disetujui dengan pengajuan yang paling membutuhkan (barang sama, wilayah berdekatan).',
    steps: [
      'Antrean berisi hibah yang sudah disetujui. Pilih satu hibah, lalu klik "Cari kandidat" — sistem mencari pengajuan yang cocok.',
      'Bandingkan skor sistem (U = urgensi, K = kerentanan, L = lama menunggu, P = pemerataan). Kandidat teratas adalah rekomendasi.',
      'Bila memilih selain rekomendasi, tulis alasannya (min. 10 karakter).',
      'Isi checklist kecocokan, lalu kirim. Donatur menerima tawaran di aplikasinya dan harus menyetujuinya.',
      'Kandidat kosong? Pastikan ada pengajuan terverifikasi dengan item katalog yang sama dan kecamatan berdekatan.',
      'Matching keliru atau penerima mengabarkan kebutuhannya sudah terpenuhi? Batalkan di kartu "Menunggu jawaban donatur" selama donatur belum menyetujui. Hibah dan pengajuan kembali ke antrean.',
    ],
    doneWhen: 'Semua pengajuan yang bisa dipasangkan sudah dikirim ke donatur.',
    next: { stage: 'pengiriman', label: 'Lanjut ke Tahap 5' },
  },
  pengiriman: {
    goal: 'Memantau barang sampai ke penerima. Setiap kartu menulis "Giliran": siapa yang harus bertindak sekarang.',
    steps: [
      'Filter "Perlu tindakan Admin" menampilkan pengiriman yang menunggu Anda.',
      'Metode "Donatur antar/kirim sendiri": Anda cukup memantau; donatur mengisi rincian & bukti kirim, penerima mengonfirmasi ongkir & penerimaan.',
      'Metode "ASA KITA atur kurir": Anda mengisi rincian kurir, memesan kurir, lalu unggah bukti kirim.',
      'Setelah penerima mengonfirmasi terima (status Diterima), cek bukti dua sisi lalu klik "Selesaikan".',
      'Kurir tidak datang / barang rusak? Gunakan tombol "Tandai gagal" beserta alasannya.',
      'Foto bukti buram, memperlihatkan wajah, atau tidak sesuai? Di kartu "Bukti foto", klik "Minta unggah ulang" dan tulis alasannya. Pengunggah diberi tahu lewat WhatsApp dan mengganti fotonya dari aplikasinya; kartu menandai "Menunggu foto baru" sampai pengganti masuk.',
    ],
    doneWhen: 'Tidak ada baris di filter "Perlu tindakan Admin".',
    next: { stage: 'banding', label: 'Lanjut ke Tahap 6' },
  },
  banding: {
    goal: 'Meninjau ulang keberatan dengan adil. Banding tidak boleh diputus oleh admin yang membuat keputusan awal.',
    steps: [
      'Klik "Ambil untuk ditinjau" agar satu banding tidak dikerjakan dua admin sekaligus.',
      'Klik "Lihat subjek & keputusan awal" untuk membaca riwayatnya.',
      'Putuskan Diterima / Ditolak dengan alasan yang jelas (min. 10 karakter).',
    ],
    doneWhen: 'Antrean banding kosong.',
    next: { stage: 'audit', label: 'Lihat Audit Log' },
  },
  data: {
    goal: 'Menemukan data apa pun dengan cepat: dari kode yang disebut pengguna (mis. #PENG-B0F5), dari daftar semua pengajuan, atau dari nama organisasi.',
    steps: [
      'Ketik kode pendek, ID lengkap, atau potongan nama organisasi, lalu Cari.',
      'Klik Buka pada hasil untuk melihat detailnya di panel kanan.',
      'Untuk organisasi, klik Kelola CP bila CP Utama tidak aktif lagi dan perlu dialihkan ke CP Operasional yang sudah terverifikasi (butuh OTP ulang).',
      'Daftar "Semua pengajuan" bisa disaring per status, termasuk yang sudah selesai, ditolak, atau dibatalkan.',
    ],
    doneWhen: 'Data yang dicari sudah ditemukan dan ditindaklanjuti.',
  },
  audit: {
    goal: 'Melihat jejak semua tindakan. Catatan tidak dapat diubah atau dihapus oleh siapa pun.',
    steps: [
      'Gunakan untuk menelusuri siapa melakukan apa dan kapan.',
      'Klik "Cek integritas" secara berkala untuk memastikan rantai catatan tidak dimanipulasi.',
    ],
    doneWhen: 'Hasil cek integritas: OK.',
  },
};

const GUIDE_SEEN_KEY = 'asakita_admin_guide_seen';

const StageGuide: React.FC<{ stage: Stage; onGo: (s: Stage) => void }> = ({ stage, onGo }) => {
  const g = STAGE_GUIDE[stage];
  // Terbuka penuh hanya saat tahap ini pertama kali dikunjungi; setelahnya ringkas satu baris.
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    const seen: string[] = JSON.parse(localStorage.getItem(GUIDE_SEEN_KEY) ?? '[]');
    setExpanded(!seen.includes(stage));
    if (!seen.includes(stage)) localStorage.setItem(GUIDE_SEEN_KEY, JSON.stringify([...seen, stage]));
  }, [stage]);

  return (
    <section className="rounded-[24px] bg-[#EAF2FB] text-[#284D71] overflow-hidden">
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center gap-3 px-5 py-3.5 text-left cursor-pointer hover:bg-[#E0ECF8] transition-colors"
        aria-expanded={expanded}
      >
        <span className="w-9 h-9 rounded-[12px] bg-white flex items-center justify-center shrink-0">
          <Lightbulb className="w-[18px] h-[18px]" />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-[13px] font-bold">Apa yang dilakukan di sini?</span>
          {!expanded && <span className="block text-[11.5px] truncate opacity-90">{g.goal}</span>}
        </span>
        <span className="text-[11.5px] font-semibold shrink-0 flex items-center gap-1">
          {expanded ? 'Sembunyikan' : `Lihat ${g.steps.length} langkah`}
          <ChevronDown className={`w-4 h-4 transition-transform ${expanded ? 'rotate-180' : ''}`} />
        </span>
      </button>
      {expanded && (
        <div className="px-5 pb-5 sm:pl-[68px] space-y-3">
          <p className="text-[12px] leading-relaxed">{g.goal}</p>
          <ol className="grid grid-cols-1 xl:grid-cols-2 gap-x-6 gap-y-2">
            {g.steps.map((t, i) => (
              <li key={t} className="flex gap-2 text-[11.5px] leading-relaxed">
                <span className="w-5 h-5 shrink-0 rounded-full bg-white text-[10px] font-bold flex items-center justify-center mt-px">
                  {i + 1}
                </span>
                <span>{t}</span>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-[11px]">
              <b>Selesai bila:</b> {g.doneWhen}
            </p>
            {g.next && (
              <button
                onClick={() => onGo(g.next!.stage)}
                className="h-9 px-3.5 rounded-[12px] bg-white text-[11.5px] font-semibold flex items-center gap-1 hover:bg-[#F5F9FD] cursor-pointer"
              >
                {g.next.label} <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

interface AdminConsoleProps {
  adminName: string;
  adminId?: string;
  onLogout: () => void;
}

interface AdminData {
  kpis?: AdminKpisDto;
  queues: Partial<Record<QueueType, AdminQueueItemDto[]>>;
  matchQueue?: AdminMatchQueueItemDto[];
  shipments?: AdminShipmentRowDto[];
  appeals?: AdminAppealItemDto[];
  audit?: AdminAuditLogRowDto[];
}

export const AdminConsole: React.FC<AdminConsoleProps> = ({ adminName, adminId, onLogout }) => {
  const [stage, setStageState] = useState<Stage>(() => {
    const saved = localStorage.getItem('asakita_admin_stage') as Stage | null;
    return saved && STAGES.some((x) => x.id === saved) ? saved : 'ringkasan';
  });
  const setStage = (st: Stage) => {
    localStorage.setItem('asakita_admin_stage', st);
    setStageState(st);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const [data, setData] = useState<AdminData>({ queues: {} });
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [subject, setSubject] = useState<{
    type: QueueType;
    id: string;
    label: string;
  } | null>(null);
  const [shipment, setShipment] = useState<AdminShipmentRowDto | null>(null);
  const [org, setOrg] = useState<{ id: string; name: string } | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [guideOpen, setGuideOpenState] = useState<boolean>(() => localStorage.getItem('asakita_admin_guide') !== 'off');
  const setGuideOpen = (fn: (v: boolean) => boolean) =>
    setGuideOpenState((v) => {
      const nv = fn(v);
      localStorage.setItem('asakita_admin_guide', nv ? 'on' : 'off');
      return nv;
    });

  const refresh = useCallback(async () => {
    setLoading(true);
    const types: QueueType[] = ['CP', 'ORGANISASI', 'DONATUR', 'HIBAH', 'PENGAJUAN'];
    const [kpis, mq, sh, ap, au, ...qs] = await Promise.allSettled([
      asakitaApi.adminKpis(),
      asakitaApi.adminMatchQueue(),
      asakitaApi.adminShipments(),
      asakitaApi.adminAppeals(),
      asakitaApi.adminAuditLog(),
      ...types.map((t) => asakitaApi.adminQueue(t)),
    ]);
    const errs: string[] = [];
    const val = <T,>(r: PromiseSettledResult<T>, name: string): T | undefined => {
      if (r.status === 'fulfilled') return r.value;
      errs.push(`${name}: ${errorText(r.reason)}`);
      return undefined;
    };
    const queues: AdminData['queues'] = {};
    types.forEach((t, i) => {
      queues[t] = val(qs[i] as PromiseSettledResult<AdminQueueItemDto[]>, `Antrean ${t}`);
    });
    setData({
      kpis: val(kpis, 'KPI'),
      matchQueue: val(mq, 'Antrean matching'),
      shipments: val(sh, 'Pengiriman'),
      appeals: val(ap, 'Banding'),
      audit: val(au, 'Audit log'),
      queues,
    });
    setErrors(errs);
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const counts: Record<Stage, number> = {
    ringkasan: 0,
    akun: (data.queues.CP?.length ?? 0) + (data.queues.ORGANISASI?.length ?? 0) + (data.queues.DONATUR?.length ?? 0),
    hibah: data.queues.HIBAH?.length ?? 0,
    pengajuan: data.queues.PENGAJUAN?.length ?? 0,
    matching: data.matchQueue?.length ?? 0,
    pengiriman: (data.shipments ?? []).filter(adminMustAct).length,
    banding: data.appeals?.length ?? 0,
    data: 0,
    audit: 0,
  };

  const openSubject = (type: QueueType, id: string, label: string) => setSubject({ type, id, label });
  const current = STAGES.find((s) => s.id === stage)!;

  return (
    <div className="min-h-[100dvh] w-full bg-[#FAF3EA] text-[#182B23] flex">
      {/* Sidebar — mengikuti frame "Sidebar" pada desain desktop Figma */}
      <aside className="w-[76px] lg:w-[232px] shrink-0 h-[100dvh] sticky top-0 bg-[#F8FAF9] flex flex-col gap-2 p-3 lg:p-5 transition-[width]">
        <div className="flex items-center justify-center lg:justify-start gap-2.5 h-[60px]">
          <AsakitaShieldLogo size={36} />
          <span className="hidden lg:inline text-[21px] font-bold text-[#0B6E3D] tracking-tight">ASA KITA</span>
        </div>
        <p className="hidden lg:block text-[10px] font-bold tracking-wider text-[#65736C] mt-1">RUANG KURATOR</p>
        <nav className="flex-1 overflow-y-auto no-scrollbar space-y-1 -mx-1 px-1">
          {STAGES.map((s) => {
            const Icon = s.icon;
            const active = s.id === stage;
            return (
              <button
                key={s.id}
                onClick={() => setStage(s.id)}
                title={s.label}
                className={`relative w-full h-12 text-left px-3 rounded-[14px] flex items-center justify-center lg:justify-start gap-2.5 transition-colors cursor-pointer ${
                  active ? 'bg-[#E7F6EC] text-[#0B6E3D]' : 'text-[#65736C] hover:bg-white'
                }`}
              >
                <Icon className="w-[19px] h-[19px] shrink-0" strokeWidth={1.8} />
                <span className={`hidden lg:inline flex-1 text-[12.5px] ${active ? 'font-bold' : ''}`}>
                  {s.step ? <span className="opacity-60 mr-1">{s.step}.</span> : null}
                  {s.label}
                </span>
                {counts[s.id] > 0 && (
                  <span className="absolute top-1 right-1 lg:static min-w-5 h-5 px-1.5 rounded-full bg-[#F97316] text-white text-[10px] font-bold flex items-center justify-center">
                    {counts[s.id]}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
        <div className="hidden lg:block rounded-[18px] bg-[#E7F6EC] text-[#0B6E3D] p-3.5 space-y-1">
          <p className="text-[13px] font-bold leading-snug">Amanah dimulai dari privasi.</p>
          <p className="text-[10px]">Sitr aktif • setiap akses tercatat</p>
        </div>
        <p className="hidden lg:block text-[10px] text-[#65736C] leading-relaxed">
          ASA KITA / v1.0
          <br />
          Barang &amp; pangan. Bukan uang.
        </p>
      </aside>

      {/* Workspace */}
      <main className="flex-1 min-w-0 p-4 lg:p-7 space-y-5">
        {/* Top bar */}
        <div className="flex items-center gap-2 lg:gap-4 h-12">
          <div className="flex-1 min-w-0 h-12 rounded-[16px] bg-white px-4 flex items-center gap-3 text-[12px] text-[#65736C]">
            <span className="w-2 h-2 rounded-full bg-[#16A34A]" />
            <span className="flex-1 truncate">
              {counts.akun + counts.hibah + counts.pengajuan + counts.matching + counts.pengiriman + counts.banding > 0
                ? `${counts.akun + counts.hibah + counts.pengajuan + counts.matching + counts.pengiriman + counts.banding} hal menunggu tindakan Anda hari ini.`
                : 'Semua antrean bersih. Terima kasih sudah menjaga amanah.'}
            </span>
          </div>
          <button
            onClick={() => setGuideOpen((v) => !v)}
            className={`h-12 px-4 rounded-[16px] flex items-center gap-2 text-[12px] font-semibold cursor-pointer ${
              guideOpen ? 'bg-[#0B6E3D] text-white' : 'bg-white text-[#0B6E3D] hover:bg-[#E7F6EC]'
            }`}
            title="Tampilkan / sembunyikan panduan"
          >
            <HelpCircle className="w-4 h-4" /> <span className="hidden md:inline">Panduan</span>
          </button>
          <button
            disabled={loading}
            onClick={() => void refresh()}
            className="w-12 h-12 rounded-[16px] bg-white flex items-center justify-center text-[#0B6E3D] hover:bg-[#E7F6EC] cursor-pointer disabled:opacity-50"
            title="Muat ulang data"
            aria-label="Muat ulang data"
          >
            <RefreshCw className={`w-4.5 h-4.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <div className="hidden xl:block w-[200px] leading-tight">
            <p className="text-[13px] font-bold truncate">{adminName} • Kurator</p>
            <p className="text-[11px] text-[#65736C]">Sesi aman • OTP terverifikasi</p>
          </div>
          <button
            onClick={onLogout}
            className="w-12 h-12 rounded-[16px] bg-white flex items-center justify-center text-[#A32B2B] hover:bg-[#FBEAE7] cursor-pointer"
            title="Keluar"
            aria-label="Keluar"
          >
            <LogOut className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Judul halaman */}
        <header>
          <p className="text-[11px] font-bold text-[#65736C]">
            {current.step ? `TAHAP ${current.step} DARI 6` : 'RUANG KURATOR'}
          </p>
          <h1 className="text-[26px] font-bold leading-tight">{current.label}</h1>
          <p className="text-[12px] text-[#65736C] mt-0.5">{current.desc}</p>
        </header>

        {guideOpen && <StageGuide stage={stage} onGo={setStage} />}

        {errors.length > 0 && (
          <div className="rounded-[18px] bg-[#FBEAE7] text-[#A32B2B] text-xs p-4">
            <b>Sebagian data gagal dimuat dari server:</b>
            <ul className="list-disc pl-5 mt-1">
              {errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
        )}
        <NoticeBar notice={notice} onClose={() => setNotice(null)} />

        {stage === 'ringkasan' && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="rounded-[24px] p-5 text-white bg-gradient-to-br from-[#16A34A] to-[#0B6E3D] shadow-[0_10px_24px_rgba(11,110,61,0.22)]">
                <p className="text-[11px] font-semibold text-white/85">Menunggu tindakan</p>
                <p className="text-[34px] font-bold leading-none mt-2">
                  {counts.akun + counts.hibah + counts.pengajuan + counts.matching + counts.pengiriman + counts.banding}
                </p>
                <p className="text-[11px] text-white/85 mt-2">di semua tahap</p>
              </div>
              {data.kpis ? (
                <>
                  <div className="rounded-[24px] p-5 bg-white">
                    <p className="text-[11px] text-[#65736C]">Median verifikasi (30 hari)</p>
                    <p className="text-[26px] font-bold mt-2">
                      {data.kpis.medianVerificationHours30d.value ?? '–'} jam
                    </p>
                    <p className="text-[11px] text-[#65736C] mt-1">Target SLA {data.kpis.slaHours.verification} jam</p>
                  </div>
                  <div className="rounded-[24px] p-5 bg-[#FBF6E3]">
                    <p className="text-[11px] text-[#805D20]">Makanan hampir kedaluwarsa</p>
                    <p className="text-[26px] font-bold mt-2 text-[#805D20]">{data.kpis.foodNearExpiry.count}</p>
                    <p className="text-[11px] text-[#805D20] mt-1">Prioritaskan di matching</p>
                  </div>
                  <div className="rounded-[24px] p-5 bg-[#F3EEFA]">
                    <p className="text-[11px] text-[#5B3F8C]">Tanda bias aktif</p>
                    <p className="text-[26px] font-bold mt-2 text-[#5B3F8C]">{data.kpis.activeBiasFlags}</p>
                    <p className="text-[11px] text-[#5B3F8C] mt-1">Diperbarui {fmtDateTime(data.kpis.generatedAt)}</p>
                  </div>
                </>
              ) : (
                <div className="xl:col-span-3 rounded-[24px] p-5 bg-white text-xs text-[#65736C] flex items-center">
                  Memuat indikator…
                </div>
              )}
            </div>

            <Card
              title="Alur kerja harian"
              subtitle="Kerjakan berurutan dari Tahap 1 sampai 6. Angka oranye = jumlah yang menunggu Anda."
            >
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {STAGES.filter((s) => s.step).map((s) => {
                  const Icon = s.icon;
                  const waiting = counts[s.id] > 0;
                  return (
                    <button
                      key={s.id}
                      onClick={() => setStage(s.id)}
                      className={`text-left rounded-[20px] p-4 transition-colors cursor-pointer ${
                        waiting ? 'bg-[#FFF4EA] hover:bg-[#FFEBD9]' : 'bg-[#F8FAF9] hover:bg-[#E7F6EC]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="w-9 h-9 rounded-[12px] bg-white flex items-center justify-center text-[#0B6E3D]">
                          <Icon className="w-4.5 h-4.5" />
                        </span>
                        <span className={`text-[22px] font-bold ${waiting ? 'text-[#F97316]' : 'text-[#0B6E3D]'}`}>
                          {counts[s.id]}
                        </span>
                      </div>
                      <p className="text-[10.5px] font-bold text-[#65736C] mt-3">TAHAP {s.step}</p>
                      <p className="text-[14px] font-bold">{s.label}</p>
                      <p className="text-[11px] text-[#65736C] mt-0.5">{s.desc}</p>
                      <p className="text-[11px] font-semibold text-[#0B6E3D] mt-2 flex items-center gap-1">
                        {waiting ? 'Kerjakan sekarang' : 'Lihat'} <ArrowRight className="w-3 h-3" />
                      </p>
                    </button>
                  );
                })}
              </div>
            </Card>
          </div>
        )}

        {stage === 'akun' && <AccountQueues queues={data.queues} onOpen={openSubject} />}
        {stage === 'hibah' && <QueueTable type="HIBAH" items={data.queues.HIBAH} onOpen={openSubject} />}
        {stage === 'pengajuan' && <QueueTable type="PENGAJUAN" items={data.queues.PENGAJUAN} onOpen={openSubject} />}
        {stage === 'matching' && <MatchingStage queue={data.matchQueue} onChanged={() => void refresh()} />}
        {stage === 'pengiriman' && <ShipmentStage rows={data.shipments} onOpen={setShipment} />}
        {stage === 'banding' && (
          <AppealStage
            appeals={data.appeals}
            myId={adminId}
            onChanged={() => void refresh()}
            onOpenSubject={openSubject}
          />
        )}
        {stage === 'data' && (
          <DataStage
            onOpenSubject={openSubject}
            onOpenShipment={(id, label) => setShipment({ id, organizationName: label } as AdminShipmentRowDto)}
            onOpenOrg={(id, name) => setOrg({ id, name })}
            onGo={setStage}
          />
        )}
        {stage === 'audit' && (
          <Card
            title="Audit log"
            subtitle="Catatan tidak bisa diubah. Gunakan cek integritas untuk memastikan tidak ada yang dimanipulasi."
            right={
              <Btn
                variant="ghost"
                onClick={async () => {
                  try {
                    const r = await asakitaApi.adminAuditIntegrityCheck();
                    setNotice({
                      tone: r.ok ? 'ok' : 'err',
                      text: r.ok
                        ? `Integritas OK (${r.checked} catatan diperiksa).`
                        : 'Integritas GAGAL — laporkan ke tim.',
                    });
                  } catch (e) {
                    setNotice({ tone: 'err', text: errorText(e) });
                  }
                }}
              >
                Cek integritas
              </Btn>
            }
          >
            {!data.audit ? (
              <Empty text="Memuat…" />
            ) : data.audit.length === 0 ? (
              <Empty text="Belum ada catatan." />
            ) : (
              <ul className="space-y-2">
                {data.audit.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-start gap-x-4 gap-y-1 px-4 py-3 rounded-[18px] bg-[#F8FAF9]">
                    <span className="font-mono-code text-[10.5px] text-[#65736C] w-[92px] shrink-0 pt-0.5">
                      {fmtDateTime(r.at)}
                    </span>
                    <span className="flex-1 min-w-[200px]">
                      <span className="block text-[12.5px] font-bold text-[#182B23]">{auditActionLabel(r.actionCode)}</span>
                      <span className="block text-[11px] text-[#65736C] mt-0.5">
                        {r.actor.name ?? (r.actor.pseudonym ? `#${r.actor.pseudonym.slice(0, 8).toUpperCase()}` : 'Sistem')}
                        {r.actor.role ? ` • ${ROLE_LABEL[r.actor.role] ?? r.actor.role}` : ''}
                        {' • '}
                        {OBJECT_LABEL[r.objectType] ?? r.objectType}
                        {r.oldStatus || r.newStatus
                          ? ` • ${renderValue(r.oldStatus ?? '–')} → ${renderValue(r.newStatus ?? '–')}`
                          : ''}
                        {r.reasonCode ? ` • alasan: ${renderValue(r.reasonCode)}` : ''}
                      </span>
                    </span>
                    <span className="font-mono-code text-[10px] text-[#9AA59F] self-center">{r.actionCode}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}
      </main>

      {subject && (
        <Drawer title={subject.label} onClose={() => setSubject(null)}>
          <SubjectPanel type={subject.type} id={subject.id} onDecided={() => void refresh()} />
        </Drawer>
      )}
      {shipment && (
        <Drawer title={`Pengiriman — ${shipment.organizationName}`} onClose={() => setShipment(null)}>
          <ShipmentPanel id={shipment.id} onChanged={() => void refresh()} />
        </Drawer>
      )}
      {org && (
        <Drawer title={`Kelola CP — ${org.name}`} onClose={() => setOrg(null)}>
          <OrgAdminPanel orgId={org.id} onChanged={() => void refresh()} />
        </Drawer>
      )}
    </div>
  );
};
