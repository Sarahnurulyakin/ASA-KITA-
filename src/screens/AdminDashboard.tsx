import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardList,
  Eye,
  FileCheck2,
  GitCompare,
  History,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Scale,
  Search,
  Shield,
  ShieldCheck,
  Sliders,
  Smartphone,
  UserCheck,
  X,
} from 'lucide-react';
import { AsakitaShieldLogo } from '../components/Illustrations';
import {
  AdminKpisDto,
  AdminMatchQueueItemDto,
  AdminSubjectDetailDto,
  asakitaApi,
  CandidateRunResultDto,
} from '../api/asakitaApi';
import { ApiError } from '../api/client';
import { PUBLIC_STATS } from '../data/mockData';
import {
  AdminTab,
  AidRequest,
  AppealTicket,
  AuditLogEntry,
  DonorNeedCard,
  KycApplicant,
  ScreenId,
} from '../types/asakita';

interface AdminDashboardProps {
  requests: AidRequest[];
  donorCards: DonorNeedCard[];
  kycQueue: KycApplicant[];
  appeals: AppealTicket[];
  auditLogs: AuditLogEntry[];
  adminKpis?: AdminKpisDto | null;
  matchQueue?: AdminMatchQueueItemDto[];
  onRefreshAdmin?: () => Promise<void> | void;
  onUpdateKyc: (id: string, status: KycApplicant['status'], note?: string) => void;
  onUpdateRequestStatus: (
    id: string,
    status: AidRequest['status'],
    label: string,
    curatorNote?: string
  ) => void;
  onUpdateAppeal: (id: string, status: AppealTicket['status']) => void;
  onLogAudit: (title: string, description: string, tone?: AuditLogEntry['tone']) => void;
  onSwitchToUser: (target: ScreenId) => void;
  onLogout?: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  requests,
  donorCards,
  kycQueue,
  appeals,
  auditLogs,
  adminKpis,
  matchQueue = [],
  onRefreshAdmin,
  onUpdateKyc,
  onUpdateRequestStatus,
  onUpdateAppeal,
  onLogAudit,
  onSwitchToUser,
  onLogout,
}) => {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [mobileMenu, setMobileMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Interactive Signed URL KYC modal
  const [inspectKyc, setInspectKyc] = useState<KycApplicant | null>(null);
  const [inspectSubject, setInspectSubject] = useState<AdminSubjectDetailDto | null>(null);
  const [signedFileUrl, setSignedFileUrl] = useState<string | null>(null);
  const [kycActionErr, setKycActionErr] = useState<string | null>(null);
  const [kycBusy, setKycBusy] = useState(false);
  const [kycRejectNote, setKycRejectNote] = useState(
    'Tulisan KTP kurang terang / perlu unggah ulang maksimal 5 MB.'
  );

  // Interactive Skor S curator drawer
  const [curateReq, setCurateReq] = useState<AidRequest | null>(null);
  const [curateSubject, setCurateSubject] = useState<AdminSubjectDetailDto | null>(null);
  const [curateErr, setCurateErr] = useState<string | null>(null);
  const [curateBusy, setCurateBusy] = useState(false);
  const [scoreU, setScoreU] = useState(90);
  const [scoreK, setScoreK] = useState(92);
  const [scoreL, setScoreL] = useState(85);
  const [scoreP, setScoreP] = useState(82);
  const [curatorNoteInput, setCuratorNoteInput] = useState(
    'Surat keterangan mitra belum berlaku. Mohon unggah dokumen terbaru.'
  );

  // Candidate run & matching
  const [candidateRun, setCandidateRun] = useState<CandidateRunResultDto | null>(null);
  const [matchBusy, setMatchBusy] = useState(false);
  const [matchMsg, setMatchMsg] = useState<string | null>(null);
  const [integrityMsg, setIntegrityMsg] = useState<string | null>(null);
  const [appealErr, setAppealErr] = useState<string | null>(null);

  const computedS = Math.round(0.35 * scoreU + 0.25 * scoreK + 0.2 * scoreL + 0.2 * scoreP);

  const pendingKycCount = kycQueue.filter((k) => k.status === 'menunggu').length;
  const pendingCurationCount = requests.filter(
    (r) => r.status === 'diajukan' || r.status === 'perlu_perbaikan'
  ).length;
  const pendingAppealsCount = appeals.filter((a) => a.status === 'menunggu').length;

  const navItems: {
    id: AdminTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    { id: 'overview', label: 'Ringkasan Kurasi', icon: <LayoutDashboard className="w-4 h-4" /> },
    {
      id: 'kyc',
      label: 'Verifikasi Akun & KYC',
      icon: <UserCheck className="w-4 h-4" />,
      badge: pendingKycCount,
    },
    {
      id: 'curation',
      label: 'Kurasi & Skor S',
      icon: <Sliders className="w-4 h-4" />,
      badge: pendingCurationCount,
    },
    {
      id: 'matching',
      label: 'Matching & Bukti 2 Sisi',
      icon: <GitCompare className="w-4 h-4" />,
    },
    {
      id: 'appeals',
      label: 'Banding & UU PDP',
      icon: <Scale className="w-4 h-4" />,
      badge: pendingAppealsCount,
    },
    { id: 'audit', label: 'Audit Log Immutable', icon: <History className="w-4 h-4" /> },
  ];

  const handleOpenSignedKyc = async (applicant: KycApplicant) => {
    setInspectKyc(applicant);
    setInspectSubject(null);
    setSignedFileUrl(null);
    setKycActionErr(null);
    onLogAudit(
      `Akses Kurator • Signed URL 5 mnt`,
      `Membuka pratinjau berkas terenkripsi ${applicant.id} (${applicant.fullName})`,
      'blue'
    );
    if (applicant.backendType && applicant.backendId) {
      try {
        const subj = await asakitaApi.adminSubject(applicant.backendType, applicant.backendId);
        setInspectSubject(subj);
        if (subj.files.length > 0) {
          const firstFile = subj.files[0];
          const view = await asakitaApi.getFileViewUrl(
            firstFile.id,
            'VERIFIKASI',
            `Verifikasi ${applicant.backendType} ${applicant.id}`
          );
          setSignedFileUrl(view.url);
        }
      } catch (e) {
        setKycActionErr(e instanceof ApiError ? e.message : 'Gagal memuat detail subjek.');
      }
    }
  };

  const handleOpenCurateReq = async (req: AidRequest) => {
    setCurateReq(req);
    setCurateSubject(null);
    setCurateErr(null);
    if (req.backendId) {
      try {
        const subj = await asakitaApi.adminSubject('PENGAJUAN', req.backendId);
        setCurateSubject(subj);
      } catch (e) {
        setCurateErr(e instanceof ApiError ? e.message : 'Gagal memuat detail pengajuan.');
      }
    }
  };

  const handleKycDecision = async (decision: 'TERVERIFIKASI' | 'PERLU_REVISI') => {
    if (!inspectKyc) return;
    setKycActionErr(null);
    if (inspectKyc.backendType && inspectKyc.backendId) {
      setKycBusy(true);
      try {
        if (decision === 'TERVERIFIKASI' && inspectSubject?.checklist?.length) {
          await asakitaApi.adminSaveChecklist(
            inspectKyc.backendType,
            inspectKyc.backendId,
            inspectSubject.checklist.map((c) => ({
              itemCode: c.itemCode,
              result: 'LOLOS',
            }))
          );
        }
        await asakitaApi.adminDecideSubject(inspectKyc.backendType, inspectKyc.backendId, {
          decision,
          reasonCode: decision === 'PERLU_REVISI' ? 'DOKUMEN_TIDAK_TERBACA' : undefined,
          reasonText: decision === 'PERLU_REVISI' ? kycRejectNote : undefined,
          version: inspectSubject?.version,
        });
        await onRefreshAdmin?.();
      } catch (e) {
        setKycActionErr(e instanceof ApiError ? e.message : 'Gagal menyimpan keputusan verifikasi.');
        setKycBusy(false);
        return;
      } finally {
        setKycBusy(false);
      }
    }
    onUpdateKyc(
      inspectKyc.id,
      decision === 'TERVERIFIKASI' ? 'disetujui' : 'perbaikan',
      decision === 'PERLU_REVISI' ? kycRejectNote : undefined
    );
    onLogAudit(
      `KYC ${inspectKyc.id} ${decision === 'TERVERIFIKASI' ? 'Disetujui' : 'Perlu Perbaikan'}`,
      decision === 'TERVERIFIKASI'
        ? `Kurator memverifikasi kelayakan ${inspectKyc.fullName}`
        : `Alasan: ${kycRejectNote}`,
      decision === 'TERVERIFIKASI' ? 'green' : 'slate'
    );
    setInspectKyc(null);
  };

  const handleRequestDecision = async (decision: 'TERVERIFIKASI' | 'PERLU_REVISI') => {
    if (!curateReq) return;
    setCurateErr(null);
    if (curateReq.backendId) {
      setCurateBusy(true);
      try {
        if (decision === 'TERVERIFIKASI' && curateSubject?.checklist?.length) {
          await asakitaApi.adminSaveChecklist(
            'PENGAJUAN',
            curateReq.backendId,
            curateSubject.checklist.map((c) => ({
              itemCode: c.itemCode,
              result: 'LOLOS',
            }))
          );
        }
        await asakitaApi.adminDecideSubject('PENGAJUAN', curateReq.backendId, {
          decision,
          reasonCode: decision === 'PERLU_REVISI' ? 'DOKUMEN_TIDAK_LENGKAP' : undefined,
          reasonText: decision === 'PERLU_REVISI' ? curatorNoteInput : undefined,
          version: curateSubject?.version ?? curateReq.version,
        });
        await onRefreshAdmin?.();
      } catch (e) {
        setCurateErr(e instanceof ApiError ? e.message : 'Gagal memutuskan kurasi pengajuan.');
        setCurateBusy(false);
        return;
      } finally {
        setCurateBusy(false);
      }
    }
    if (decision === 'TERVERIFIKASI') {
      onUpdateRequestStatus(curateReq.id, 'dikurasi', `Lolos Kurasi • Skor ${computedS}`);
      onLogAudit(
        `Kurasi ${curateReq.id} Disetujui`,
        `Skor S = ${computedS} • Masuk daftar matching Donatur`,
        'green'
      );
    } else {
      onUpdateRequestStatus(curateReq.id, 'perlu_perbaikan', 'Perlu Aksi', curatorNoteInput);
      onLogAudit(`Kurasi ${curateReq.id} Perlu Perbaikan`, curatorNoteInput, 'slate');
    }
    setCurateReq(null);
  };

  const handleRunCandidates = async (donationId: string) => {
    setMatchBusy(true);
    setMatchMsg(null);
    try {
      const run = await asakitaApi.adminCreateCandidateRun(donationId);
      setCandidateRun(run);
      if (run.candidates.length === 0) {
        setMatchMsg(
          `0 kandidat lolos filter (${run.excluded.length} tidak memenuhi kriteria E1–E8).`
        );
      }
    } catch (e) {
      setMatchMsg(e instanceof ApiError ? e.message : 'Gagal menjalankan kandidat matching.');
    } finally {
      setMatchBusy(false);
    }
  };

  const handleCreateMatch = async (cand: CandidateRunResultDto['candidates'][number]) => {
    if (!candidateRun) return;
    setMatchBusy(true);
    setMatchMsg(null);
    try {
      await asakitaApi.adminCreateMatch({
        candidateRunId: candidateRun.candidateRunId,
        donationId: cand.donationId,
        aidRequestId: cand.aidRequestId,
        selectionReason:
          cand.rank !== 1 ? 'Dipilih berdasarkan kesiapan distribusi dan wilayah.' : undefined,
        checklist: [
          { itemCode: 'CK-MAT-01', result: 'LOLOS' },
          { itemCode: 'CK-MAT-02', result: 'LOLOS' },
          { itemCode: 'CK-MAT-03', result: 'LOLOS' },
          { itemCode: 'CK-MAT-04', result: 'LOLOS' },
          ...(cand.rank !== 1 ? [{ itemCode: 'CK-MAT-05', result: 'LOLOS' as const }] : []),
        ],
      });
      setMatchMsg('Matching berhasil dibuat & notifikasi dikirim ke Donatur!');
      setCandidateRun(null);
      await onRefreshAdmin?.();
    } catch (e) {
      setMatchMsg(e instanceof ApiError ? e.message : 'Gagal membuat matching.');
    } finally {
      setMatchBusy(false);
    }
  };

  const handleAppealDecision = async (
    ticket: AppealTicket,
    decision: 'DITERIMA' | 'DITOLAK'
  ) => {
    setAppealErr(null);
    if (ticket.backendId) {
      try {
        if (!ticket.reviewerAdminId) {
          await asakitaApi.adminClaimAppeal(ticket.backendId);
        }
        await asakitaApi.adminDecideAppeal(
          ticket.backendId,
          decision,
          decision === 'DITERIMA'
            ? 'Dokumen dan situasi telah diverifikasi ulang oleh kurator independen.'
            : 'Belum memenuhi syarat pengecualian atau verifikasi.',
          ticket.version
        );
        await onRefreshAdmin?.();
      } catch (e) {
        setAppealErr(e instanceof ApiError ? e.message : 'Gagal memproses banding.');
        return;
      }
    }
    onUpdateAppeal(ticket.id, decision === 'DITERIMA' ? 'disetujui' : 'ditolak');
    onLogAudit(
      `Tiket ${ticket.id} ${decision === 'DITERIMA' ? 'Disetujui' : 'Ditolak'}`,
      `Kurator memutus tindak lanjut ${ticket.refCode}`,
      decision === 'DITERIMA' ? 'green' : 'slate'
    );
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#E5EBE7]">
      <div className="p-4 border-b border-[#E5EBE7] flex items-center gap-3">
        <AsakitaShieldLogo size={40} />
        <div>
          <p className="text-sm font-extrabold text-[#16221B] tracking-wide">ASAKITA</p>
          <p className="text-[10.5px] font-bold text-[#147A42]">Panel Admin Kurator</p>
        </div>
      </div>

      <div className="p-3 space-y-1 flex-1 overflow-y-auto">
        <p className="px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#6E8075]">
          Menu Kurator
        </p>
        {navItems.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setMobileMenu(false);
              }}
              className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between transition cursor-pointer ${
                active
                  ? 'bg-[#EAF6EF] text-[#147A42]'
                  : 'text-[#3B4F43] hover:bg-[#F4F7F5]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                {item.icon}
                <span>{item.label}</span>
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-[#147A42] text-white text-[10px] font-extrabold">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="p-3 border-t border-[#E5EBE7] space-y-2">
        <div className="rounded-xl bg-[#F4F8F5] border border-[#DCEADF] p-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-[#147A42] text-white text-xs font-extrabold flex items-center justify-center">
              SN
            </div>
            <div>
              <p className="text-xs font-extrabold text-[#16221B]">Kurator Siti N.A.</p>
              <p className="text-[10px] text-[#147A42] font-bold">RBAC: ADMIN_KURATOR</p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onSwitchToUser('home')}
          className="w-full py-2 px-3 rounded-xl border border-[#CFE3D6] text-[#147A42] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#EAF6EF] cursor-pointer"
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>Buka Sisi User (PWA)</span>
        </button>

        <button
          type="button"
          onClick={() => (onLogout ? onLogout() : onSwitchToUser('login'))}
          className="w-full py-2 px-3 rounded-xl bg-[#FEF2F2] text-[#DC2626] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#FEE2E2] cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Keluar</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-[100dvh] w-full bg-[#F4F7F5] text-[#16221B] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 h-[100dvh] sticky top-0">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenu && (
        <div
          className="fixed inset-0 z-50 bg-black/45 lg:hidden flex"
          onClick={() => setMobileMenu(false)}
        >
          <div className="w-68 h-full" onClick={(e) => e.stopPropagation()}>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Desktop Bar */}
        <header className="bg-white border-b border-[#E5EBE7] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenu(true)}
              className="lg:hidden w-9 h-9 rounded-xl border border-[#DCE3DF] flex items-center justify-center cursor-pointer"
            >
              <Menu className="w-4.5 h-4.5" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold text-[#16221B]">
                  {navItems.find((n) => n.id === tab)?.label}
                </h1>
                <span className="px-2 py-0.5 rounded-full bg-[#EAF6EF] text-[#147A42] text-[10px] font-extrabold">
                  /admin • Desktop 1440
                </span>
              </div>
              <p className="text-[11px] text-[#5B6E63]">
                Non-Custodial Kurasi • SLA Verifikasi &le; 24 Jam • UU PDP No. 27/2022
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative hidden sm:block">
              <Search className="w-3.5 h-3.5 text-[#6E8075] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kode #AKN / #PENG / #HIB..."
                className="pl-8 pr-3 py-2 rounded-xl bg-[#F7F9F8] border border-[#DCE3DF] text-xs font-medium w-60 focus:outline-none focus:border-[#147A42]"
              />
            </div>

            <button
              type="button"
              onClick={() => onSwitchToUser('donor-home')}
              className="px-3 py-2 rounded-xl bg-[#F4F8F5] border border-[#DCEADF] text-xs font-bold text-[#147A42] hover:bg-[#EAF6EF] cursor-pointer"
            >
              Preview Donatur (4D)
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 max-w-[1220px] w-full mx-auto space-y-5">
          {/* OVERVIEW TAB */}
          {tab === 'overview' && (
            <>
              <div className="asakita-gradient rounded-2xl p-5 text-white flex flex-wrap items-center justify-between gap-4 shadow-sm">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/15 text-[11px] font-bold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Kurasi Adil &amp; Transparan • 0% Data Publik Terbuka</span>
                  </span>
                  <h2 className="text-xl font-extrabold mt-2">
                    Selamat bertugas, Kurator Siti N.A.
                  </h2>
                  <p className="text-xs text-white/85 mt-1">
                    Semua akses berkas KTP &amp; surat mitra menggunakan Signed URL 5 menit dan
                    dicatat permanen ke Audit Log Immutable.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTab('kyc')}
                    className="px-4 py-2.5 rounded-xl bg-white text-[#147A42] text-xs font-extrabold cursor-pointer"
                  >
                    Periksa Antrean KYC ({pendingKycCount})
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="bg-white rounded-2xl p-4 border border-[#E5EBE7] asakita-card-shadow">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#5B6E63]">Antrean KYC</span>
                    <img src="/assets/glossy-sitr.png" alt="KYC" className="w-9 h-9 rounded-xl" />
                  </div>
                  <p className="text-2xl font-extrabold text-[#147A42] mt-2">
                    {adminKpis
                      ? (adminKpis.queues.DONATUR?.waiting ?? 0) +
                        (adminKpis.queues.ORGANISASI?.waiting ?? 0) +
                        (adminKpis.queues.CP?.waiting ?? 0)
                      : pendingKycCount}
                  </p>
                  <p className="text-[11px] text-[#6E8075] mt-0.5">Menunggu verifikasi kurator</p>
                </div>

                <div className="bg-white rounded-2xl p-4 border border-[#E5EBE7] asakita-card-shadow">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#5B6E63]">Kurasi Pengajuan</span>
                    <img src="/assets/glossy-pangan.png" alt="Kurasi" className="w-9 h-9 rounded-xl" />
                  </div>
                  <p className="text-2xl font-extrabold text-[#1D4ED8] mt-2">
                    {adminKpis ? adminKpis.queues.PENGAJUAN?.waiting ?? 0 : pendingCurationCount}
                  </p>
                  <p className="text-[11px] text-[#6E8075] mt-0.5">Perlu hitung Skor S / revisi</p>
                </div>

                <div className="bg-white rounded-2xl p-4 border border-[#E5EBE7] asakita-card-shadow">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#5B6E63]">Banding &amp; BR-06</span>
                    <img
                      src="/assets/glossy-perhatian.png"
                      alt="Banding"
                      className="w-9 h-9 rounded-xl"
                    />
                  </div>
                  <p className="text-2xl font-extrabold text-[#D97706] mt-2">
                    {adminKpis
                      ? (adminKpis.queues.BANDING?.waiting ?? 0) + (adminKpis.activeBiasFlags ?? 0)
                      : pendingAppealsCount}
                  </p>
                  <p className="text-[11px] text-[#6E8075] mt-0.5">Tiket banding &amp; flag bias</p>
                </div>

                <div className="bg-white rounded-2xl p-4 border border-[#E5EBE7] asakita-card-shadow">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#5B6E63]">Tepat Sasaran</span>
                    <img
                      src="/assets/glossy-berhasil.png"
                      alt="Tepat"
                      className="w-9 h-9 rounded-xl"
                    />
                  </div>
                  <p className="text-2xl font-extrabold text-[#147A42] mt-2">
                    {PUBLIC_STATS.onTargetRate}
                  </p>
                  <p className="text-[11px] text-[#6E8075] mt-0.5">
                    {PUBLIC_STATS.totalDistributed} paket tersalur
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Quick KYC Table */}
                <div className="bg-white rounded-2xl p-4 border border-[#E5EBE7] asakita-card-shadow space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-[#16221B]">
                      Verifikasi Berkas Terbaru
                    </h3>
                    <button
                      type="button"
                      onClick={() => setTab('kyc')}
                      className="text-xs font-bold text-[#147A42] cursor-pointer"
                    >
                      Lihat Semua →
                    </button>
                  </div>
                  <div className="divide-y divide-[#EFF3F0]">
                    {kycQueue.map((k) => (
                      <div key={k.id} className="py-2.5 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-extrabold text-[#16221B]">
                            {k.id} • {k.fullName}{' '}
                            <span className="text-[10.5px] font-bold text-[#5B6E63]">
                              ({k.role})
                            </span>
                          </p>
                          <p className="text-[11px] text-[#6E8075]">{k.docType}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenSignedKyc(k)}
                          className="px-3 py-1.5 rounded-lg bg-[#EAF6EF] text-[#147A42] text-[11px] font-bold cursor-pointer"
                        >
                          Periksa
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recent Audit Logs */}
                <div className="bg-white rounded-2xl p-4 border border-[#E5EBE7] asakita-card-shadow space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-[#16221B]">
                      Audit Log Immutable (UU PDP)
                    </h3>
                    <button
                      type="button"
                      onClick={() => setTab('audit')}
                      className="text-xs font-bold text-[#147A42] cursor-pointer"
                    >
                      Buka Log →
                    </button>
                  </div>
                  <div className="space-y-2">
                    {auditLogs.slice(0, 4).map((log) => (
                      <div
                        key={log.id}
                        className="p-2.5 rounded-xl bg-[#F7F9F8] border border-[#E5EBE7]"
                      >
                        <p className="text-xs font-extrabold text-[#147A42]">{log.title}</p>
                        <p className="text-[11px] text-[#4E6156] mt-0.5">{log.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* KYC VERIFICATION TAB */}
          {tab === 'kyc' && (
            <div className="bg-white rounded-2xl border border-[#E5EBE7] asakita-card-shadow overflow-hidden">
              <div className="p-4 border-b border-[#E5EBE7] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-[#16221B]">
                    Antrean Verifikasi Identitas &amp; Berkas (KYC)
                  </h2>
                  <p className="text-[11px] text-[#5B6E63]">
                    Setiap pembukaan KTP via Signed URL otomatis tercatat di audit log immutable.
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#EEF8F2] text-[#147A42] text-xs font-bold">
                  Enkripsi AES-256 + Masking Sitr
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F7F9F8] text-[#5B6E63] border-b border-[#E5EBE7]">
                    <tr>
                      <th className="px-4 py-3 font-bold">Kode Akun</th>
                      <th className="px-4 py-3 font-bold">Nama (Masking)</th>
                      <th className="px-4 py-3 font-bold">Peran &amp; Wilayah</th>
                      <th className="px-4 py-3 font-bold">Dokumen</th>
                      <th className="px-4 py-3 font-bold">Status</th>
                      <th className="px-4 py-3 font-bold text-right">Aksi Kurator</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFF3F0]">
                    {kycQueue
                      .filter(
                        (k) =>
                          !searchQuery ||
                          k.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          k.fullName.toLowerCase().includes(searchQuery.toLowerCase())
                      )
                      .map((item) => (
                        <tr key={item.id} className="hover:bg-[#FAFDFB]">
                          <td className="px-4 py-3 font-extrabold text-[#147A42]">{item.id}</td>
                          <td className="px-4 py-3">
                            <p className="font-bold text-[#16221B]">{item.fullName}</p>
                            <p className="text-[11px] text-[#6E8075]">
                              Sitr: {item.initials} • {item.phone}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <span className="uppercase text-[10px] font-extrabold px-2 py-0.5 rounded bg-[#F2F5F3] text-[#304539]">
                              {item.role}
                            </span>
                            <p className="text-[11px] text-[#5B6E63] mt-1">{item.district}</p>
                          </td>
                          <td className="px-4 py-3 text-[11px] text-[#3B4F43]">{item.docType}</td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[10.5px] font-extrabold ${
                                item.status === 'disetujui'
                                  ? 'bg-[#EAF6EF] text-[#147A42]'
                                  : item.status === 'perbaikan'
                                  ? 'bg-[#FEF3C7] text-[#B45309]'
                                  : 'bg-[#EFF6FF] text-[#1D4ED8]'
                              }`}
                            >
                              {item.status === 'disetujui'
                                ? 'Terverifikasi'
                                : item.status === 'perbaikan'
                                ? 'Perlu Perbaikan'
                                : 'Menunggu'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleOpenSignedKyc(item)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#147A42] text-white font-bold text-[11px] cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Buka Signed URL</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* CURATION & SKOR S TAB */}
          {tab === 'curation' && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl p-4 border border-[#E5EBE7] asakita-card-shadow flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-extrabold text-[#16221B]">
                    Kurasi Pengajuan Penerima &amp; Penilaian Skor S
                  </h2>
                  <p className="text-[11px] text-[#5B6E63]">
                    Rumus objektif: <strong>S = 0,35U + 0,25K + 0,20L + 0,20P</strong> • Cek Filter
                    Adab (BR-09) &amp; Kuota 2/bulan (BR-07).
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#EAF6EF] text-[#147A42] text-xs font-bold">
                  Perubahan status langsung sinkron ke layar Penerima
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {requests
                  .filter(
                    (r) =>
                      !searchQuery ||
                      r.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      r.itemName.toLowerCase().includes(searchQuery.toLowerCase())
                  )
                  .map((req) => (
                    <div
                      key={req.id}
                      className="bg-white rounded-2xl p-4 border border-[#E5EBE7] asakita-card-shadow flex flex-col justify-between space-y-3"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold text-[#147A42]">{req.id}</span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold ${
                              req.status === 'selesai' || req.status === 'dikirim'
                                ? 'bg-[#EAF6EF] text-[#147A42]'
                                : req.status === 'perlu_perbaikan'
                                ? 'bg-[#FEF3C7] text-[#B45309]'
                                : req.status === 'ditolak'
                                ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                : 'bg-[#EFF6FF] text-[#1D4ED8]'
                            }`}
                          >
                            {req.statusLabel}
                          </span>
                        </div>
                        <p className="text-sm font-extrabold text-[#16221B]">
                          {req.itemName} • {req.familyCount} jiwa
                        </p>
                        <p className="text-xs text-[#55695E] leading-relaxed">"{req.reason}"</p>
                        <div className="flex flex-wrap gap-1.5 text-[10.5px] font-semibold text-[#4E6156]">
                          <span className="px-2 py-0.5 rounded bg-[#F4F7F5]">
                            Urgensi: {req.urgency}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-[#F4F7F5]">{req.district}</span>
                          <span className="px-2 py-0.5 rounded bg-[#F4F7F5]">
                            {req.pickupLabel}
                          </span>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[#EFF3F0] flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleOpenCurateReq(req)}
                          className="flex-1 py-2 rounded-xl bg-[#147A42] text-white text-xs font-bold cursor-pointer"
                        >
                          Kurasi &amp; Hitung Skor S
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* MATCHING & BUKTI 2 SISI TAB */}
          {tab === 'matching' && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl p-4 border border-[#E5EBE7] asakita-card-shadow">
                <h2 className="text-sm font-extrabold text-[#16221B]">
                  Antrean Matching &amp; Monitoring Bukti Dua Sisi
                </h2>
                <p className="text-[11px] text-[#5B6E63] mt-0.5">
                  Hitung kandidat objektif (E1–E8 &amp; Skor S), buat matching ke pengajuan
                  terverifikasi, lalu pantau persetujuan Donatur (Sitr) dan bukti dua sisi.
                </p>
              </div>

              {matchMsg && (
                <div className="rounded-xl bg-[#EEF8F2] border border-[#CFE3D6] p-3 text-xs font-bold text-[#147A42]">
                  {matchMsg}
                </div>
              )}

              {matchQueue.length > 0 && (
                <div className="bg-white rounded-2xl p-4 border border-[#CFE3D6] asakita-card-shadow space-y-3">
                  <h3 className="text-xs font-extrabold text-[#147A42]">
                    Hibah Siap Dicocokkan ({matchQueue.length})
                  </h3>
                  <div className="space-y-2">
                    {matchQueue.map((mq) => (
                      <div
                        key={mq.donationId}
                        className="p-3 rounded-xl bg-[#F7F9F8] border border-[#E5EBE7] flex flex-wrap items-center justify-between gap-2"
                      >
                        <div>
                          <p className="text-xs font-extrabold text-[#16221B]">
                            #HIB-{mq.donationId.slice(-4).toUpperCase()} • {mq.item} ({mq.qtyAvailable} unit)
                          </p>
                          <p className="text-[11px] text-[#5B6E63]">
                            {mq.kind} • {mq.district} • {mq.preferredMethod}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={matchBusy}
                          onClick={() => void handleRunCandidates(mq.donationId)}
                          className="px-3 py-1.5 rounded-lg bg-[#147A42] disabled:opacity-50 text-white text-[11px] font-bold cursor-pointer"
                        >
                          {matchBusy ? 'Menghitung...' : 'Hitung Kandidat (Skor S)'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {candidateRun && candidateRun.candidates.length > 0 && (
                <div className="bg-white rounded-2xl p-4 border border-[#147A42] asakita-card-shadow space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-extrabold text-[#147A42]">
                      Hasil Peringkat Kandidat ({candidateRun.algorithmVersion})
                    </h3>
                    <button
                      type="button"
                      onClick={() => setCandidateRun(null)}
                      className="text-xs font-bold text-[#6E8075] cursor-pointer"
                    >
                      Tutup
                    </button>
                  </div>
                  <div className="space-y-2">
                    {candidateRun.candidates.map((c) => (
                      <div
                        key={`${c.donationId}-${c.aidRequestId}`}
                        className="p-3 rounded-xl bg-[#F4F9F6] border border-[#DCEADF] flex flex-wrap items-center justify-between gap-2"
                      >
                        <div>
                          <p className="text-xs font-extrabold text-[#16221B]">
                            #{c.rank} {c.recommended ? '(Rekomendasi)' : ''} • {c.organization.category} ({c.organization.districtName})
                          </p>
                          <p className="text-[11px] text-[#355A45]">
                            Alokasi {c.allocationQty} • Jarak {c.distanceKm} km • Skor S = {c.score.sDisplay} (U:{c.score.u} K:{c.score.k} L:{c.score.l} P:{c.score.p})
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={matchBusy}
                          onClick={() => void handleCreateMatch(c)}
                          className="px-3 py-1.5 rounded-lg bg-[#147A42] disabled:opacity-50 text-white text-[11px] font-bold cursor-pointer"
                        >
                          Buat Matching
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {donorCards.map((card) => (
                  <div
                    key={card.id}
                    className="bg-white rounded-2xl p-4 border border-[#E5EBE7] asakita-card-shadow space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-[#147A42]">
                        {card.hibahCode} ↔ {card.code}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold ${
                          card.status === 'selesai'
                            ? 'bg-[#EAF6EF] text-[#147A42]'
                            : card.status === 'berjalan'
                            ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                            : 'bg-[#FEF3C7] text-[#B45309]'
                        }`}
                      >
                        {card.status === 'selesai'
                          ? 'Bukti 2 Sisi Sah'
                          : card.status === 'berjalan'
                          ? 'Berjalan • Kontak Aktif'
                          : 'Menunggu Tinjauan Donatur'}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-[#F7F9F8] border border-[#E5EBE7]">
                      <p className="text-xs font-extrabold text-[#16221B]">
                        {card.initials} ({card.district}) • Skor S: {card.score}/100
                      </p>
                      <p className="text-[11px] text-[#5B6E63] mt-0.5">
                        {card.itemName} • {card.pickupLabel}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="rounded-xl border border-[#E5EBE7] p-2">
                        <img
                          src="/assets/parcel-photo.png"
                          alt="Bukti Kirim"
                          className="w-full h-20 object-cover rounded-lg"
                        />
                        <p className="text-[10.5px] font-bold text-[#147A42] mt-1.5">
                          Bukti Kirim (Donatur) ✓
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#E5EBE7] p-2">
                        <img
                          src="/assets/parcel-photo.png"
                          alt="Bukti Terima"
                          className="w-full h-20 object-cover rounded-lg"
                        />
                        <p className="text-[10.5px] font-bold text-[#147A42] mt-1.5">
                          {card.status === 'selesai'
                            ? 'Bukti Terima (Penerima) ✓'
                            : 'Menunggu konfirmasi'}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* APPEALS & UU PDP TAB */}
          {tab === 'appeals' && (
            <div className="space-y-3.5">
              <div className="bg-white rounded-2xl p-4 border border-[#E5EBE7] asakita-card-shadow">
                <h2 className="text-sm font-extrabold text-[#16221B]">
                  Kanal Banding Independen, Flag Bias (BR-06) &amp; Hapus Akun (UU PDP)
                </h2>
                <p className="text-[11px] text-[#5B6E63] mt-0.5">
                  Ditinjau kurator independen yang berbeda dari kurator pemeriksa awal.
                </p>
              </div>

              {appealErr && (
                <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3 text-xs font-bold text-[#DC2626]">
                  {appealErr}
                </div>
              )}
              <div className="space-y-3">
                {appeals.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="bg-white rounded-2xl p-4 border border-[#E5EBE7] asakita-card-shadow flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-extrabold text-[#147A42]">{ticket.id}</span>
                        <span className="px-2 py-0.5 rounded bg-[#F2F5F3] text-[10px] font-bold text-[#304539]">
                          {ticket.type === 'banding'
                            ? 'Banding Penerima'
                            : ticket.type === 'bias_br06'
                            ? 'Alert BR-06 (Penolakan ≥ 2×)'
                            : 'Hapus Akun UU PDP'}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] text-[10px] font-bold">
                          {ticket.slaRemaining}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-[#16221B]">
                        {ticket.refCode} • {ticket.applicantInitials} • {ticket.district}
                      </p>
                      <p className="text-xs text-[#55695E]">{ticket.reason}</p>
                      <p className="text-[11px] font-semibold text-[#147A42] flex items-center gap-1">
                        <FileCheck2 className="w-3.5 h-3.5" />
                        <span>Lampiran: {ticket.attachment}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {ticket.status === 'menunggu' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleAppealDecision(ticket, 'DITERIMA')}
                            className="px-3.5 py-2 rounded-xl bg-[#147A42] text-white text-xs font-bold cursor-pointer"
                          >
                            Setujui
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleAppealDecision(ticket, 'DITOLAK')}
                            className="px-3.5 py-2 rounded-xl border border-[#FCA5A5] text-[#DC2626] text-xs font-bold cursor-pointer"
                          >
                            Tolak
                          </button>
                        </>
                      ) : (
                        <span
                          className={`px-3 py-1.5 rounded-full text-xs font-extrabold ${
                            ticket.status === 'disetujui'
                              ? 'bg-[#EAF6EF] text-[#147A42]'
                              : 'bg-[#FEE2E2] text-[#B91C1C]'
                          }`}
                        >
                          {ticket.status === 'disetujui' ? 'Disetujui ✓' : 'Ditolak'}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* IMMUTABLE AUDIT LOG TAB */}
          {tab === 'audit' && (
            <div className="bg-white rounded-2xl border border-[#E5EBE7] asakita-card-shadow overflow-hidden">
              <div className="p-4 border-b border-[#E5EBE7] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-[#16221B]">
                    Audit Log Immutable (UU PDP Pasal 20 &amp; 35)
                  </h2>
                  <p className="text-[11px] text-[#5B6E63]">
                    Catatan append-only — tidak dapat diubah atau dihapus oleh admin sekalipun.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      setIntegrityMsg(null);
                      try {
                        const res = await asakitaApi.adminAuditIntegrityCheck();
                        setIntegrityMsg(
                          res.ok
                            ? `Rantai hash valid (${res.checked} entri diperiksa) ✓`
                            : 'Peringatan: ditemukan ketidaksesuaian rantai hash!'
                        );
                      } catch (e) {
                        setIntegrityMsg(
                          e instanceof ApiError ? e.message : 'Gagal memeriksa integritas audit.'
                        );
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#EAF6EF] text-[#147A42] text-xs font-bold cursor-pointer"
                  >
                    Cek Integritas Hash
                  </button>
                  <Lock className="w-5 h-5 text-[#147A42]" />
                </div>
              </div>
              {integrityMsg && (
                <div className="px-4 py-2 bg-[#EEF8F2] border-b border-[#DCEADF] text-xs font-bold text-[#147A42]">
                  {integrityMsg}
                </div>
              )}

              <div className="divide-y divide-[#EFF3F0]">
                {auditLogs.map((log) => (
                  <div key={log.id} className="p-4 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className="w-8 h-8 rounded-xl bg-[#EAF6EF] text-[#147A42] flex items-center justify-center shrink-0">
                        <Shield className="w-4 h-4" />
                      </span>
                      <div>
                        <p className="text-xs font-extrabold text-[#16221B]">{log.title}</p>
                        <p className="text-xs text-[#55695E] mt-0.5">{log.description}</p>
                      </div>
                    </div>
                    <span className="text-[10.5px] font-semibold text-[#6E8075] shrink-0">
                      {log.timestamp}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Modal Inspect Signed URL KYC */}
      {inspectKyc && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setInspectKyc(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full p-5 space-y-4 shadow-2xl animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-[#16221B]">
                  Verifikasi Berkas {inspectKyc.id}
                </h3>
                <p className="text-[11px] text-[#147A42] font-bold">
                  Signed URL aktif 5 menit • Tercatat di Audit Log
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectKyc(null)}
                className="w-8 h-8 rounded-full bg-[#F2F5F3] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-[#DCEAFE] via-[#EFF6FF] to-[#E0F2FE] border border-[#BFDBFE] p-4 text-[#1E3A8A]">
              <div className="flex justify-between text-[10px] font-extrabold uppercase">
                <span>{inspectKyc.backendType ?? 'KYC'} • Berkas Verifikasi</span>
                <span>AES-256 Decrypted View</span>
              </div>
              <p className="text-sm font-extrabold mt-2">{inspectKyc.fullName}</p>
              <p className="text-xs font-mono mt-1">
                {inspectSubject
                  ? `Status: ${inspectSubject.status} (v${inspectSubject.version}) • ${inspectSubject.files.length} berkas`
                  : 'NIK 327304••••••••0002'}
              </p>
              <p className="text-xs mt-1">{inspectKyc.district}</p>
              <p className="text-[11px] text-[#1E40AF] mt-2 font-semibold">
                Pendukung: {inspectKyc.docType}
              </p>
              {signedFileUrl && (
                <a
                  href={signedFileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block mt-2 text-[11px] font-extrabold underline text-[#1D4ED8]"
                >
                  Buka Berkas Terenkripsi (Signed URL) →
                </a>
              )}
            </div>

            {inspectSubject?.checklist && inspectSubject.checklist.length > 0 && (
              <div className="rounded-xl bg-[#F7F9F8] border border-[#E5EBE7] p-3 space-y-1">
                <p className="text-[11px] font-extrabold text-[#16221B]">
                  Daftar Periksa ({inspectSubject.checklist.length} butir)
                </p>
                {inspectSubject.checklist.map((c) => (
                  <p key={c.itemCode} className="text-[10.5px] text-[#4E6156]">
                    • {c.itemCode}: {c.label} ({c.result ?? 'BELUM'})
                  </p>
                ))}
              </div>
            )}

            {kycActionErr && (
              <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-2.5 text-xs font-bold text-[#DC2626]">
                {kycActionErr}
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold text-[#2B3D32] mb-1">
                Catatan Kurator (jika perlu perbaikan)
              </label>
              <input
                type="text"
                value={kycRejectNote}
                onChange={(e) => setKycRejectNote(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#DCE3DF] text-xs font-medium"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={kycBusy}
                onClick={() => void handleKycDecision('TERVERIFIKASI')}
                className="py-3 rounded-xl bg-[#147A42] disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{kycBusy ? 'Memproses...' : 'Verifikasi & Aktifkan'}</span>
              </button>
              <button
                type="button"
                disabled={kycBusy}
                onClick={() => void handleKycDecision('PERLU_REVISI')}
                className="py-3 rounded-xl border border-[#F59E0B] disabled:opacity-60 text-[#B45309] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <AlertTriangle className="w-4 h-4" />
                <span>Minta Foto Ulang</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Kurasi & Hitung Skor S */}
      {curateReq && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setCurateReq(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full p-5 space-y-4 shadow-2xl animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-[#16221B]">
                  Kurasi {curateReq.id} • {curateReq.itemName}
                </h3>
                <p className="text-[11px] text-[#5B6E63]">
                  {curateReq.district} • {curateReq.familyCount} jiwa • Urgensi {curateReq.urgency}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCurateReq(null)}
                className="w-8 h-8 rounded-full bg-[#F2F5F3] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#F4F9F6] border border-[#DCEADF] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#147A42]">
                  Skor Kebutuhan S = {computedS} / 100
                </span>
                <span className="text-[10.5px] font-bold text-[#4E6156]">
                  0,35U + 0,25K + 0,20L + 0,20P
                </span>
              </div>

              {[
                { label: 'U • Urgensi (35%)', val: scoreU, set: setScoreU },
                { label: 'K • Kerentanan (25%)', val: scoreK, set: setScoreK },
                { label: 'L • Lokasi (20%)', val: scoreL, set: setScoreL },
                { label: 'P • Pemerataan (20%)', val: scoreP, set: setScoreP },
              ].map((s) => (
                <div key={s.label} className="flex items-center gap-3 text-xs">
                  <span className="w-36 font-semibold text-[#304539]">{s.label}</span>
                  <input
                    type="range"
                    min={40}
                    max={100}
                    value={s.val}
                    onChange={(e) => s.set(Number(e.target.value))}
                    className="flex-1 accent-[#147A42]"
                  />
                  <span className="w-8 text-right font-extrabold">{s.val}</span>
                </div>
              ))}
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#2B3D32] mb-1">
                Alasan Kurator (jika dikembalikan untuk perbaikan)
              </label>
              <textarea
                rows={2}
                value={curatorNoteInput}
                onChange={(e) => setCuratorNoteInput(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-[#DCE3DF] text-xs font-medium"
              />
            </div>

            {curateErr && (
              <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-2.5 text-xs font-bold text-[#DC2626]">
                {curateErr}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={curateBusy}
                onClick={() => void handleRequestDecision('TERVERIFIKASI')}
                className="py-3 rounded-xl bg-[#147A42] disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>{curateBusy ? 'Menyimpan...' : 'Setujui ke Matching'}</span>
              </button>
              <button
                type="button"
                disabled={curateBusy}
                onClick={() => void handleRequestDecision('PERLU_REVISI')}
                className="py-3 rounded-xl border border-[#EA580C] disabled:opacity-60 text-[#C2410C] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ClipboardList className="w-4 h-4" />
                <span>Minta Perbaikan</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
