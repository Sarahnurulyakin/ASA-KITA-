import { useCallback, useEffect, useState } from 'react';
import {
  AdminKpisDto,
  AdminMatchQueueItemDto,
  asakitaApi,
  CatalogItemDto,
  DistrictDto,
  DonationListItemDto,
  MeDto,
  NotificationDto,
  OrgCategoryDto,
} from './api/asakitaApi';
import {
  createSamplePngBlob,
  getAuthToken,
  setAuthToken,
  uploadFileTwoStep,
} from './api/client';
import {
  formatShortDate,
  mapAidRequestListItem,
  mapAppealToTicket,
  mapAuditLogRow,
  mapCatalogItem,
  mapDonorMatchToCard,
  mapFileAccessToAuditLog,
  mapFrontendUrgency,
  mapMeToUserProfile,
  mapQueueItemToKyc,
  shortCode,
} from './api/mappers';
import { DemoToolkit, SimFlag } from './components/DemoToolkit';
import { MobileFrame } from './components/ui/Primitives';
import {
  AID_CATALOG,
  DEFAULT_DONOR_DRAFT,
  DEFAULT_USER,
  DONOR_CARDS,
  INITIAL_APPEAL_TICKETS,
  INITIAL_AUDIT_LOGS,
  INITIAL_KYC_QUEUE,
  INITIAL_REQUESTS,
} from './data/mockData';
import { AdminDashboard } from './screens/AdminDashboard';
import {
  ForgotDoneScreen,
  ForgotPasswordScreen,
  KycScreen,
  LoginScreen,
  OtpScreen,
  RegisterScreen,
  RegisterSuccessScreen,
} from './screens/AuthScreens';
import {
  DonorContactProofScreen,
  DonorDoneScreen,
  DonorMatchingListScreen,
  DonorPdpScreen,
  DonorPhotoPreviewScreen,
  DonorProfileScreen,
  DonorRejectScreen,
  DonorReviewSitrScreen,
  DonorSentScreen,
} from './screens/DonorMatchingScreens';
import {
  DonorFormFoodScreen,
  DonorFormGoodsScreen,
  DonorHomeScreen,
  DonorMethodScreen,
  DonorSubmittedScreen,
} from './screens/DonorScreen';
import {
  OfflineScreen,
  OnboardingScreen,
  PublicDashboardScreen,
  SplashScreen,
  WelcomeScreen,
} from './screens/OnboardingScreens';
import { DeleteDoneScreen, EditProfileScreen, ProfileScreen } from './screens/ProfileScreens';
import { CatalogScreen, HistoryScreen, ReceiverHomeScreen } from './screens/ReceiverHomeHistory';
import {
  RequestDetailScreen,
  RequestDocsScreen,
  RequestDraft,
  RequestPreviewScreen,
  RequestSubmittedScreen,
} from './screens/ReceiverRequestFlow';
import {
  AppealScreen,
  ConfirmDoneScreen,
  ConfirmReceiptScreen,
  NeedsRevisionScreen,
  TrackScreen,
} from './screens/ReceiverTrackingAppeal';
import {
  AidCategory,
  AidItem,
  AidRequest,
  AppealTicket,
  AuditLogEntry,
  DonorGiftDraft,
  DonorNeedCard,
  KycApplicant,
  ScreenId,
  UserProfile,
  UserRole,
} from './types/asakita';

function getInitialScreen(): ScreenId {
  if (typeof window !== 'undefined') {
    const path = window.location.pathname.toLowerCase();
    const hash = window.location.hash.toLowerCase();
    if (path.startsWith('/admin') || hash.includes('admin')) {
      return 'admin';
    }
  }
  return 'splash';
}

export function App() {
  const [screen, setScreen] = useState<ScreenId>(getInitialScreen);
  const [prevScreen, setPrevScreen] = useState<ScreenId>('welcome');
  const [simFlag, setSimFlag] = useState<SimFlag>(null);

  const [beConnected, setBeConnected] = useState(false);
  const [districts, setDistricts] = useState<DistrictDto[]>([]);
  const [rawCatalog, setRawCatalog] = useState<CatalogItemDto[]>([]);
  const [catalogItems, setCatalogItems] = useState<AidItem[]>(AID_CATALOG);
  const [orgCategories, setOrgCategories] = useState<OrgCategoryDto[]>([]);
  const [otpChallengeId, setOtpChallengeId] = useState<string | null>(null);

  const [user, setUser] = useState<UserProfile>(DEFAULT_USER);
  const [requests, setRequests] = useState<AidRequest[]>(INITIAL_REQUESTS);
  const [orgQuotaActive, setOrgQuotaActive] = useState<number | null>(null);
  const [donations, setDonations] = useState<DonationListItemDto[]>([]);
  const [lastDonationCode, setLastDonationCode] = useState('#HIB-905');
  const [donorCards, setDonorCards] = useState<DonorNeedCard[]>(DONOR_CARDS);
  const [kycQueue, setKycQueue] = useState<KycApplicant[]>(INITIAL_KYC_QUEUE);
  const [appeals, setAppeals] = useState<AppealTicket[]>(INITIAL_APPEAL_TICKETS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [notifications, setNotifications] = useState<NotificationDto[]>([]);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);

  const [adminKpis, setAdminKpis] = useState<AdminKpisDto | null>(null);
  const [matchQueue, setMatchQueue] = useState<AdminMatchQueueItemDto[]>([]);

  const [selectedRequestId, setSelectedRequestId] = useState<string>('#PENG-2041');
  const [selectedDonorCardId, setSelectedDonorCardId] = useState<string>('dn-1');
  const [catalogCategory, setCatalogCategory] = useState<AidCategory>('Semua');

  const [draft, setDraft] = useState<RequestDraft>({
    item: AID_CATALOG[0],
    familyCount: 3,
    urgency: 'Mendesak',
    reason: '',
    district: DEFAULT_USER.district,
    pickupMethod: 'masjid',
    docAttached: false,
    attachmentFile: null,
    indicativeScore: null,
  });

  const [donorDraft, setDonorDraft] = useState<DonorGiftDraft>(DEFAULT_DONOR_DRAFT);
  const [donorPhotoFile, setDonorPhotoFile] = useState<File | null>(null);
  const [dispatchProofFile, setDispatchProofFile] = useState<File | null>(null);

  // Load master data and health on mount
  useEffect(() => {
    let active = true;
    Promise.allSettled([
      asakitaApi.health(),
      asakitaApi.getDistricts(),
      asakitaApi.getCatalogItems(),
      asakitaApi.getOrgCategories(),
    ]).then(([healthRes, distRes, catRes, orgCatRes]) => {
      if (!active) return;
      if (healthRes.status === 'fulfilled') setBeConnected(true);
      if (distRes.status === 'fulfilled' && distRes.value.length > 0) {
        setDistricts(distRes.value);
        const first = distRes.value[0];
        setDonorDraft((d) => ({
          ...d,
          districtId: d.districtId ?? first.id,
          district: `${first.name} (${first.regency})`,
        }));
      }
      if (catRes.status === 'fulfilled' && catRes.value.length > 0) {
        setRawCatalog(catRes.value);
        const mapped = catRes.value.map(mapCatalogItem);
        setCatalogItems(mapped);
        setDraft((d) => ({ ...d, item: mapped[0] }));
      }
      if (orgCatRes.status === 'fulfilled' && orgCatRes.value.length > 0) {
        setOrgCategories(orgCatRes.value);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const refreshNotifications = useCallback(async () => {
    try {
      const res = await asakitaApi.listNotifications();
      setNotifications(res.data);
      setUnreadNotifCount(res.meta.unreadCount ?? res.data.filter((n) => !n.readAt).length);
    } catch {
      // ignore
    }
  }, []);

  const refreshCpData = useCallback(async (districtName = 'Bandung') => {
    const [orgRes, reqRes] = await Promise.allSettled([
      asakitaApi.getCurrentOrganization(),
      asakitaApi.listAidRequests(),
    ]);
    if (orgRes.status === 'fulfilled') {
      setOrgQuotaActive(orgRes.value.quota.active);
    }
    if (reqRes.status === 'fulfilled') {
      const mapped = reqRes.value.map((r) => mapAidRequestListItem(r, districtName));
      setRequests(mapped);
      if (mapped.length > 0) {
        setSelectedRequestId((prev) =>
          mapped.some((m) => m.id === prev) ? prev : mapped[0].id
        );
      }
    }
  }, []);

  const refreshDonorData = useCallback(async () => {
    const [profRes, donRes, matchRes] = await Promise.allSettled([
      asakitaApi.getDonorProfile(),
      asakitaApi.listDonations(),
      asakitaApi.listDonorMatches(),
    ]);
    if (profRes.status === 'fulfilled') {
      setUser((u) => ({
        ...u,
        anonymousDonorMode: profRes.value.isAnonymous,
        donorVerificationStatus: profRes.value.verificationStatus,
      }));
    }
    if (donRes.status === 'fulfilled') {
      setDonations(donRes.value);
    }
    if (matchRes.status === 'fulfilled') {
      const mapped = matchRes.value.map(mapDonorMatchToCard);
      setDonorCards(mapped);
      if (mapped.length > 0) {
        setSelectedDonorCardId((prev) =>
          mapped.some((m) => m.id === prev) ? prev : mapped[0].id
        );
      }
    }
  }, []);

  const refreshAdminData = useCallback(async () => {
    const [kpiRes, qDon, qOrg, qCp, qHibah, reqRes, mqRes, aplRes, audRes] =
      await Promise.allSettled([
        asakitaApi.adminKpis(),
        asakitaApi.adminQueue('DONATUR'),
        asakitaApi.adminQueue('ORGANISASI'),
        asakitaApi.adminQueue('CP'),
        asakitaApi.adminQueue('HIBAH'),
        asakitaApi.adminListAidRequests(),
        asakitaApi.adminMatchQueue(),
        asakitaApi.adminAppeals(),
        asakitaApi.adminAuditLog(),
      ]);

    if (kpiRes.status === 'fulfilled') setAdminKpis(kpiRes.value);
    const mergedKyc: KycApplicant[] = [
      ...(qOrg.status === 'fulfilled'
        ? qOrg.value.map((x) => mapQueueItemToKyc(x, 'ORGANISASI'))
        : []),
      ...(qCp.status === 'fulfilled' ? qCp.value.map((x) => mapQueueItemToKyc(x, 'CP')) : []),
      ...(qDon.status === 'fulfilled'
        ? qDon.value.map((x) => mapQueueItemToKyc(x, 'DONATUR'))
        : []),
      ...(qHibah.status === 'fulfilled'
        ? qHibah.value.map((x) => ({
            id: shortCode('HIB', x.id),
            backendType: 'HIBAH' as const,
            backendId: x.id,
            fullName: x.label,
            initials: 'HIB',
            role: 'donatur' as const,
            phone: '-',
            district: String(x.extra?.kind ?? 'BARANG'),
            docType: 'FOTO_HIBAH',
            submittedAt: formatShortDate(x.waitingSince),
            status: 'menunggu' as const,
          }))
        : []),
    ];
    if (
      qOrg.status === 'fulfilled' ||
      qCp.status === 'fulfilled' ||
      qDon.status === 'fulfilled' ||
      qHibah.status === 'fulfilled'
    ) {
      setKycQueue(mergedKyc);
    }
    if (reqRes.status === 'fulfilled') {
      setRequests(
        reqRes.value.map((r) => ({
          id: shortCode('PENG', r.id),
          backendId: r.id,
          itemId: r.itemName.toLowerCase(),
          itemName: r.itemName,
          subtitle: `${r.organizationName} • ${r.qtyRequested} unit`,
          status:
            r.status === 'DIAJUKAN'
              ? 'diajukan'
              : r.status === 'TERVERIFIKASI' || r.status === 'DALAM_PROSES'
              ? 'dikurasi'
              : r.status === 'TERPENUHI'
              ? 'selesai'
              : r.status === 'PERLU_REVISI'
              ? 'perlu_perbaikan'
              : 'ditolak',
          statusLabel: r.status,
          date: formatShortDate(r.createdAt),
          familyCount: r.qtyRequested,
          urgency: r.urgency === 'MENDESAK' ? 'Mendesak' : r.urgency === 'MINGGU_INI' ? 'Mingguan' : 'Reguler',
          reason: `Organisasi ${r.organizationName}`,
          pickupMethod: 'masjid',
          pickupLabel: r.organizationName,
          district: 'Bandung',
          items: [r.itemName],
        }))
      );
    }
    if (mqRes.status === 'fulfilled') setMatchQueue(mqRes.value);
    if (aplRes.status === 'fulfilled') setAppeals(aplRes.value.map(mapAppealToTicket));
    if (audRes.status === 'fulfilled') setAuditLogs(audRes.value.map(mapAuditLogRow));
  }, []);

  const hydrateFromMe = useCallback(
    async (me: MeDto): Promise<UserRole> => {
      const profile = mapMeToUserProfile(me);
      setUser(profile);
      setBeConnected(true);
      await refreshNotifications();
      if (profile.role === 'admin') {
        await refreshAdminData();
      } else if (profile.role === 'donatur') {
        await refreshDonorData();
      } else if (me.cpMembership) {
        await refreshCpData(profile.district);
      }
      return profile.role;
    },
    [refreshAdminData, refreshCpData, refreshDonorData, refreshNotifications]
  );

  // Restore existing session on load if token exists
  useEffect(() => {
    if (!getAuthToken()) return;
    asakitaApi
      .me()
      .then((me) => hydrateFromMe(me))
      .catch(() => {
        setAuthToken(null);
      });
  }, [hydrateFromMe]);

  // Apply accessibility large-text CSS variable (125%)
  useEffect(() => {
    document.documentElement.style.setProperty(
      '--asakita-scale',
      user.largeTextMode && screen !== 'admin' ? '1.2' : '1'
    );
  }, [user.largeTextMode, screen]);

  // Keep URL cleanly in sync when switching between /admin and user PWA
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (screen === 'admin' && window.location.pathname !== '/admin') {
      window.history.replaceState(null, '', '/admin');
    } else if (screen !== 'admin' && window.location.pathname.startsWith('/admin')) {
      window.history.replaceState(null, '', '/');
    }
  }, [screen]);

  const navigate = (next: ScreenId, flag: SimFlag = null) => {
    setPrevScreen(screen);
    setSimFlag(flag);
    setScreen(next);
  };

  const appendAuditLog = (
    title: string,
    description: string,
    tone: AuditLogEntry['tone'] = 'blue'
  ) => {
    setAuditLogs((prev) => [
      {
        id: `log-${Date.now()}-${prev.length}`,
        title,
        description,
        timestamp: 'Baru saja',
        tone,
      },
      ...prev,
    ]);
  };

  const activeQuotaUsed =
    orgQuotaActive !== null
      ? Math.min(2, orgQuotaActive)
      : Math.min(
          2,
          requests.filter(
            (r) => r.status === 'diajukan' || r.status === 'dikurasi' || r.status === 'dikirim'
          ).length
        );
  const completedCount = requests.filter((r) => r.status === 'selesai').length;
  const selectedRequest = requests.find((r) => r.id === selectedRequestId) ?? requests[0];
  const selectedDonorCard = donorCards.find((c) => c.id === selectedDonorCardId) ?? donorCards[0];

  const handleOpenRequest = async (req: AidRequest) => {
    setSelectedRequestId(req.id);
    if (req.backendId && getAuthToken()) {
      try {
        const detail = await asakitaApi.getAidRequest(req.backendId);
        setRequests((prev) =>
          prev.map((r) =>
            r.id === req.id
              ? {
                  ...r,
                  version: detail.version,
                  reason: detail.reasonText,
                  activeShipmentId: detail.activeShipmentId,
                  sDisplay: detail.score?.sDisplay ?? r.sDisplay,
                  curatorNote: detail.lastDecision?.reasonCode ?? r.curatorNote,
                }
              : r
          )
        );
      } catch {
        // ignore
      }
    }
    if (req.status === 'perlu_perbaikan') {
      navigate('needs-revision');
    } else if (req.status === 'ditolak') {
      navigate('appeal');
    } else {
      navigate('track');
    }
  };

  const handleQuickApply = () => {
    if (activeQuotaUsed >= 2) {
      navigate('home', 'quota-full');
      return;
    }
    setCatalogCategory('Semua');
    navigate('catalog');
  };

  const handleStartDonorGift = (kind: 'barang' | 'makanan') => {
    const matchedCatalog = rawCatalog.find((c) =>
      kind === 'barang' ? c.kind === 'BARANG' : c.kind === 'MAKANAN'
    );
    setDonorDraft((d) => ({
      ...d,
      kind,
      catalogItemId: matchedCatalog?.id ?? (kind === 'barang' ? 'BRG-SELIMUT' : 'MKN-NASI-KOTAK'),
      name: matchedCatalog?.name ?? (kind === 'barang' ? 'Selimut' : 'Nasi kotak'),
      unit: matchedCatalog?.unit ?? (kind === 'barang' ? 'lembar' : 'kotak'),
      qty: kind === 'barang' ? 5 : 15,
    }));
    navigate(kind === 'barang' ? 'donor-form-goods' : 'donor-form-food');
  };

  const handlePreviewAidRequest = async () => {
    if (!getAuthToken() || !user.cpMembershipId) {
      navigate('request-preview');
      return;
    }
    const res = await asakitaApi.previewAidRequest({
      catalogItemId: draft.item.id,
      qtyRequested: draft.qtyRequested ?? draft.familyCount,
      beneficiaries: draft.familyCount,
      vulnerableCount: draft.vulnerableCount ?? Math.max(0, draft.familyCount - 1),
      urgency: mapFrontendUrgency(draft.urgency),
      reasonText: draft.reason,
    });
    setDraft((d) => ({ ...d, indicativeScore: res.indicativeScore.sDisplay }));
    navigate('request-preview');
  };

  const handleConfirmSubmitRequest = async () => {
    if (getAuthToken() && user.cpMembershipId) {
      const attachmentFileIds: string[] = [];
      if (draft.attachmentFile && user.organizationId) {
        const ct =
          draft.attachmentFile.type === 'image/jpeg' ||
          draft.attachmentFile.type === 'image/png' ||
          draft.attachmentFile.type === 'application/pdf'
            ? draft.attachmentFile.type
            : 'application/pdf';
        const uploaded = await uploadFileTwoStep({
          file: draft.attachmentFile,
          contentType: ct,
          kind: 'DOK_PENGAJUAN',
          subjectType: 'ORGANISASI',
          subjectId: user.organizationId,
        });
        attachmentFileIds.push(uploaded.fileId);
      }

      const created = await asakitaApi.createAidRequest({
        catalogItemId: draft.item.id,
        qtyRequested: draft.qtyRequested ?? draft.familyCount,
        beneficiaries: draft.familyCount,
        vulnerableCount: draft.vulnerableCount ?? Math.max(0, draft.familyCount - 1),
        urgency: mapFrontendUrgency(draft.urgency),
        reasonText: draft.reason,
        honestyDeclared: true,
        attachmentFileIds,
      });
      await refreshCpData(user.district);
      setSelectedRequestId(shortCode('PENG', created.id));
      navigate('request-submitted');
      return;
    }

    const newId = `#PENG-${2042 + requests.length - INITIAL_REQUESTS.length}`;
    const pickupLabel =
      draft.pickupMethod === 'masjid'
        ? 'Titik Masjid Al-Amanah'
        : draft.pickupMethod === 'kurir'
        ? 'Kurir Relawan'
        : 'Alamat Tepat (Sitr)';

    const newReq: AidRequest = {
      id: newId,
      itemId: draft.item.id,
      itemName: draft.item.name,
      subtitle: draft.item.shortDesc,
      status: 'diajukan',
      statusLabel: 'Menunggu Kurasi Admin',
      date: '15 Des 2026',
      familyCount: draft.familyCount,
      urgency: draft.urgency,
      reason: draft.reason,
      pickupMethod: draft.pickupMethod,
      pickupLabel,
      district: draft.district,
      items: draft.item.contents,
    };

    setRequests((prev) => [newReq, ...prev]);
    setSelectedRequestId(newId);
    navigate('request-submitted');
  };

  const handleCompleteReceipt = async (
    rating: number,
    feedback: string,
    photoFile?: File | null
  ) => {
    if (getAuthToken() && selectedRequest?.activeShipmentId) {
      const shipmentId = selectedRequest.activeShipmentId;
      const fileToUpload = photoFile ?? createSamplePngBlob();
      const ct =
        photoFile?.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
      const uploaded = await uploadFileTwoStep({
        file: fileToUpload,
        contentType: ct,
        kind: 'BUKTI_TERIMA',
        subjectType: 'PENGIRIMAN',
        subjectId: shipmentId,
      });
      await asakitaApi.confirmReceipt(shipmentId, {
        photoFileIds: [uploaded.fileId],
        qtyOk: true,
        fitOk: true,
        qtyReceived: selectedRequest.qtyRequested ?? selectedRequest.familyCount,
        rating,
        prayer: feedback,
        prayerPublic: true,
      });
      await refreshCpData(user.district);
      navigate('confirm-done');
      return;
    }

    setRequests((prev) =>
      prev.map((r) =>
        r.id === selectedRequest.id
          ? {
              ...r,
              status: 'selesai',
              statusLabel: 'Tuntas & Terverifikasi',
              rating,
              feedback,
            }
          : r
      )
    );
    navigate('confirm-done');
  };

  const handleSubmitDonation = async () => {
    if (getAuthToken() && user.id) {
      const fileToUpload = donorPhotoFile ?? createSamplePngBlob();
      const ct = donorPhotoFile?.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
      const uploaded = await uploadFileTwoStep({
        file: fileToUpload,
        contentType: ct,
        kind: 'FOTO_HIBAH',
        subjectType: 'DONATUR',
        subjectId: user.id,
      });
      const nowMs = Date.now();
      const readyFrom = new Date(nowMs + 5 * 60 * 1000).toISOString();
      const readyUntil = new Date(nowMs + 72 * 3600 * 1000).toISOString();
      const bestBefore =
        donorDraft.kind === 'makanan'
          ? new Date(nowMs + Math.max(3, donorDraft.hoursRemaining) * 3600 * 1000).toISOString()
          : undefined;
      const distId = donorDraft.districtId || districts[0]?.id || 'DEV-CIBIRU';
      const distObj = districts.find((d) => d.id === distId);
      const lat = distObj ? Number(distObj.centroidLat) : -6.92;
      const lng = distObj ? Number(distObj.centroidLng) : 107.72;

      const created = await asakitaApi.createDonation({
        catalogItemId:
          donorDraft.catalogItemId ??
          (donorDraft.kind === 'barang' ? 'BRG-SELIMUT' : 'MKN-NASI-KOTAK'),
        qtyTotal: donorDraft.qty,
        condition:
          donorDraft.kind === 'barang'
            ? donorDraft.condition.toLowerCase().includes('baru')
              ? 'BARU'
              : 'LAYAK_PAKAI'
            : undefined,
        isHalal: donorDraft.kind === 'makanan' ? donorDraft.halalHygienic : undefined,
        isSealed: donorDraft.kind === 'makanan' ? donorDraft.sealed : undefined,
        bestBefore,
        description: donorDraft.name,
        readyFrom,
        readyUntil,
        preferredMethod: donorDraft.method === 'posko' ? 'METODE_1' : 'METODE_2',
        pickup: {
          lat,
          lng,
          address: donorDraft.pickupAddress ?? 'Jl. Manisi No. 12, Cibiru, Bandung',
          districtId: distId,
        },
        photoFileIds: [uploaded.fileId],
        eligibilityDeclared: true,
      });
      setLastDonationCode(shortCode('HIB', created.id));
      await refreshDonorData();
    }
    navigate('donor-submitted');
  };

  const handleLogout = async () => {
    try {
      await asakitaApi.logout();
    } catch {
      setAuthToken(null);
    }
    setUser(DEFAULT_USER);
    navigate('login');
  };

  const darkStatusScreens: ScreenId[] = [
    'splash',
    'request-submitted',
    'track',
    'needs-revision',
    'confirm-done',
    'donor-submitted',
    'donor-sent',
    'donor-done',
  ];
  const isDarkStatus = darkStatusScreens.includes(screen);

  const trackedRequest: AidRequest =
    simFlag === 'track-diajukan' && selectedRequest
      ? {
          ...selectedRequest,
          id: '#PENG-2042',
          status: 'diajukan',
          statusLabel: 'Menunggu Kurasi Admin',
        }
      : selectedRequest;

  if (screen === 'admin') {
    return (
      <>
        <AdminDashboard
          requests={requests}
          donorCards={donorCards}
          kycQueue={kycQueue}
          appeals={appeals}
          auditLogs={auditLogs}
          adminKpis={adminKpis}
          matchQueue={matchQueue}
          onRefreshAdmin={refreshAdminData}
          onUpdateKyc={(id, status, note) =>
            setKycQueue((prev) =>
              prev.map((k) => (k.id === id ? { ...k, status, note } : k))
            )
          }
          onUpdateRequestStatus={(id, status, statusLabel, curatorNote) =>
            setRequests((prev) =>
              prev.map((r) =>
                r.id === id ? { ...r, status, statusLabel, curatorNote } : r
              )
            )
          }
          onUpdateAppeal={(id, status) =>
            setAppeals((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)))
          }
          onLogAudit={appendAuditLog}
          onSwitchToUser={(target) => {
            setUser((u) => ({
              ...u,
              role: target.startsWith('donor') ? 'donatur' : 'penerima',
            }));
            navigate(target);
          }}
          onLogout={handleLogout}
        />
        <DemoToolkit
          currentScreen={screen}
          onJump={(target, flag) => navigate(target, flag ?? null)}
        />
      </>
    );
  }

  return (
    <div className="min-h-[100dvh] w-full flex items-center justify-center md:py-2">
      <MobileFrame darkStatusBar={isDarkStatus}>
        {beConnected && (
          <div className="px-4 py-0.5 bg-[#EAF6EF] text-[#147A42] text-[9.5px] font-bold text-center border-b border-[#D4E8DC] shrink-0">
            API Terhubung ({user.activeBackendRole ?? 'Publik'})
          </div>
        )}

        {/* FASE 0 */}
        {screen === 'splash' && <SplashScreen onNavigate={(s) => navigate(s)} />}
        {screen === 'onboarding-1' && <OnboardingScreen step={1} onNavigate={(s) => navigate(s)} />}
        {screen === 'onboarding-2' && <OnboardingScreen step={2} onNavigate={(s) => navigate(s)} />}
        {screen === 'onboarding-3' && <OnboardingScreen step={3} onNavigate={(s) => navigate(s)} />}
        {screen === 'welcome' && <WelcomeScreen onNavigate={(s) => navigate(s)} />}
        {screen === 'public-dashboard' && (
          <PublicDashboardScreen
            onBack={() =>
              navigate(prevScreen === 'public-dashboard' ? 'welcome' : prevScreen)
            }
          />
        )}
        {screen === 'offline' && (
          <OfflineScreen onRetry={() => navigate(prevScreen === 'offline' ? 'home' : prevScreen)} />
        )}
        {screen === 'register' && (
          <RegisterScreen
            role={user.role === 'donatur' ? 'donatur' : 'penerima'}
            setRole={(role) => setUser((u) => ({ ...u, role }))}
            fullName={user.fullName}
            setFullName={(fullName) => {
              const initials = fullName
                .trim()
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 2)
                .map((p) => p[0].toUpperCase() + '.')
                .join('');
              setUser((u) => ({ ...u, fullName, initials }));
            }}
            phone={user.phone}
            setPhone={(phone) => setUser((u) => ({ ...u, phone }))}
            district={user.district}
            districtId={user.districtId}
            districts={districts}
            setDistrict={(district, districtId) =>
              setUser((u) => ({ ...u, district, districtId: districtId ?? u.districtId }))
            }
            forceValidationError={simFlag === 'register-err'}
            onClearError={() => setSimFlag(null)}
            onBack={() => navigate('welcome')}
            onSubmit={async ({ password, districtId, ageConfirmed }) => {
              const challenge = await asakitaApi.register({
                name: user.fullName,
                phone: user.phone,
                districtId,
                password,
                ageConfirmed,
                consentVersion: '2026-12-v1',
              });
              setOtpChallengeId(challenge.otpChallengeId);
              navigate('otp');
            }}
          />
        )}
        {screen === 'otp' && (
          <OtpScreen
            phone={user.phone}
            otpChallengeId={otpChallengeId}
            forceError={simFlag === 'otp-err'}
            onClearError={() => setSimFlag(null)}
            onBack={() => navigate('register')}
            onResend={async () => {
              if (!otpChallengeId) return;
              const next = await asakitaApi.resendOtp(otpChallengeId);
              setOtpChallengeId(next.otpChallengeId);
            }}
            onVerified={async (code) => {
              if (otpChallengeId) {
                await asakitaApi.verifyOtp(otpChallengeId, code);
                const me = await asakitaApi.me();
                setUser((u) => ({
                  ...mapMeToUserProfile(me),
                  role: u.role,
                }));
              }
              navigate('kyc');
            }}
          />
        )}
        {screen === 'kyc' && (
          <KycScreen
            role={user.role === 'donatur' ? 'donatur' : 'penerima'}
            orgCategories={orgCategories}
            anonymousMode={user.anonymousDonorMode}
            setAnonymousMode={(anonymousDonorMode) =>
              setUser((u) => ({ ...u, anonymousDonorMode }))
            }
            forceBlurryModal={simFlag === 'kyc-blur'}
            onCloseBlurryModal={() => setSimFlag(null)}
            onBack={() => navigate('otp')}
            onSubmit={async (payload) => {
              if (getAuthToken() && user.id) {
                if (user.role === 'donatur') {
                  await asakitaApi.createDonorProfile({
                    isAnonymous: user.anonymousDonorMode,
                    displayName: user.anonymousDonorMode ? undefined : user.fullName,
                  });
                  if (payload?.ktpFile) {
                    const ct =
                      payload.ktpFile.type === 'application/pdf'
                        ? 'application/pdf'
                        : payload.ktpFile.type === 'image/jpeg'
                        ? 'image/jpeg'
                        : 'image/png';
                    await uploadFileTwoStep({
                      file: payload.ktpFile,
                      contentType: ct,
                      kind: 'KTP',
                      subjectType: 'DONATUR',
                      subjectId: user.id,
                    });
                  }
                } else if (payload) {
                  const distId = user.districtId || districts[0]?.id || 'DEV-CIBIRU';
                  const distObj = districts.find((d) => d.id === distId);
                  const createdOrg = await asakitaApi.createOrganization({
                    name: payload.orgName,
                    categoryCode: payload.categoryCode,
                    addressLine: payload.addressLine,
                    districtId: distId,
                    lat: distObj ? Number(distObj.centroidLat) : -6.92,
                    lng: distObj ? Number(distObj.centroidLng) : 107.72,
                    description: payload.description,
                    positionTitle: payload.positionTitle,
                  });
                 if (!payload.orgDocFile || !payload.ktpFile || !payload.suratCpFile) {
                    throw new Error('Lengkapi seluruh berkas sebelum mengirim.');
                    }
                      const orgDoc = payload.orgDocFile;
                      const ktpDoc = payload.ktpFile;
                      const suratCpDoc = payload.suratCpFile;
                  await uploadFileTwoStep({
                    file: orgDoc,
                    contentType:
                      orgDoc.type === 'image/jpeg'
                        ? 'image/jpeg'
                        : orgDoc.type === 'image/png'
                        ? 'image/png'
                        : 'application/pdf',
                    kind: 'DOK_ORGANISASI',
                    subjectType: 'ORGANISASI',
                    subjectId: createdOrg.organizationId,
                  });
                  await uploadFileTwoStep({
                    file: ktpDoc,
                    contentType:
                      ktpDoc.type === 'application/pdf'
                        ? 'application/pdf'
                        : ktpDoc.type === 'image/jpeg'
                        ? 'image/jpeg'
                        : 'image/png',
                    kind: 'KTP',
                    subjectType: 'CP',
                    subjectId: createdOrg.membershipId,
                  });
                  await uploadFileTwoStep({
                    file: suratCpDoc,
                    contentType:
                      suratCpDoc.type === 'image/jpeg'
                        ? 'image/jpeg'
                        : suratCpDoc.type === 'image/png'
                        ? 'image/png'
                        : 'application/pdf',
                    kind: 'SURAT_CP',
                    subjectType: 'CP',
                    subjectId: createdOrg.membershipId,
                  });
                  await asakitaApi.submitCurrentOrganization();
                }
                const me = await asakitaApi.me();
                setUser(mapMeToUserProfile(me));
              }
              navigate('register-success');
            }}
          />
        )}
        {screen === 'register-success' && (
          <RegisterSuccessScreen
            accountCode={user.accountCode}
            onNavigate={(s) => navigate(s)}
          />
        )}
        {screen === 'login' && (
          <LoginScreen
            phone={user.phone}
            forceLoginError={simFlag === 'login-err'}
            forcePendingModal={simFlag === 'login-pending'}
            onClosePendingModal={() => setSimFlag(null)}
            onLoginSubmit={async (loginPhone, password) => {
              const session = await asakitaApi.login(loginPhone, password);
              if (session.stepUpRequired && session.stepUpChallengeId) {
                return {
                  role: 'admin',
                  stepUpRequired: true,
                  stepUpChallengeId: session.stepUpChallengeId,
                };
              }
              const me = await asakitaApi.me();
              const resolvedRole = await hydrateFromMe(me);
              return { role: resolvedRole, stepUpRequired: false };
            }}
            onStepUpSubmit={async (challengeId, code) => {
              await asakitaApi.stepUpVerify(challengeId, code);
              const me = await asakitaApi.me();
              await hydrateFromMe(me);
            }}
            onLoginSuccess={(role) => {
              setUser((u) => ({ ...u, role }));
              if (role === 'admin') {
                navigate('admin');
              } else if (role === 'donatur') {
                navigate('donor-home');
              } else {
                navigate('home');
              }
            }}
            onNavigate={(s) => navigate(s)}
          />
        )}
        {screen === 'forgot-password' && (
          <ForgotPasswordScreen
            phone={user.phone}
            onBack={() => navigate('login')}
            onSuccess={() => navigate('forgot-done')}
          />
        )}
        {screen === 'forgot-done' && (
          <ForgotDoneScreen onGoLogin={() => navigate('login')} />
        )}

        {/* FASE 1: PENERIMA (3P) */}
        {screen === 'home' && (
          <ReceiverHomeScreen
            user={user}
            requests={requests}
            notifications={notifications}
            unreadCount={unreadNotifCount}
            onMarkNotifRead={async (id) => {
              try {
                await asakitaApi.markNotificationRead(id);
                await refreshNotifications();
              } catch {
                // ignore
              }
            }}
            monthlyQuotaUsed={simFlag === 'quota-full' ? 2 : activeQuotaUsed}
            forceQuotaModal={simFlag === 'quota-full'}
            onCloseQuotaModal={() => setSimFlag(null)}
            onNavigate={(s) => navigate(s)}
            onSelectCategoryQuick={(cat) => {
              setCatalogCategory(cat);
              navigate('catalog');
            }}
            onOpenRequest={(req) => void handleOpenRequest(req)}
            onQuickApply={handleQuickApply}
          />
        )}
        {screen === 'catalog' && (
          <CatalogScreen
            initialCategory={catalogCategory}
            catalogItems={catalogItems}
            selectedItem={draft.item}
            onSelectItem={(item) => setDraft((d) => ({ ...d, item }))}
            onBack={() => navigate('home')}
            onNext={() => navigate('request-detail')}
          />
        )}
        {screen === 'request-detail' && (
          <RequestDetailScreen
            draft={draft}
            onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}
            forceSensitiveModal={simFlag === 'sitr-sensitive'}
            onCloseSensitiveModal={() => setSimFlag(null)}
            onBack={() => navigate('catalog')}
            onNext={() => navigate('request-docs')}
          />
        )}
        {screen === 'request-docs' && (
          <RequestDocsScreen
            draft={draft}
            districts={districts}
            onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}
            forceUploadError={simFlag === 'docs-err'}
            onClearUploadError={() => setSimFlag(null)}
            onBack={() => navigate('request-detail')}
            onNext={handlePreviewAidRequest}
          />
        )}
        {screen === 'request-preview' && (
          <RequestPreviewScreen
            user={user}
            draft={draft}
            monthlyQuotaUsed={activeQuotaUsed}
            onBack={() => navigate('request-docs')}
            onConfirmSubmit={handleConfirmSubmitRequest}
          />
        )}
        {screen === 'request-submitted' && (
          <RequestSubmittedScreen
            requestId={selectedRequest?.id ?? '#PENG-BARU'}
            draft={draft}
            onNavigate={(s) => navigate(s)}
          />
        )}
        {screen === 'history' && (
          <HistoryScreen
            requests={requests}
            onNavigate={(s) => navigate(s)}
            onSelectRequest={(req) => void handleOpenRequest(req)}
            onQuickApply={handleQuickApply}
          />
        )}
        {screen === 'track' && selectedRequest && (
          <TrackScreen
            request={trackedRequest}
            onBack={() => navigate('history')}
            onConfirmReceipt={() => navigate('confirm-receipt')}
            onRefresh={() => void refreshCpData(user.district)}
          />
        )}
        {screen === 'needs-revision' && selectedRequest && (
          <NeedsRevisionScreen
            request={requests.find((r) => r.status === 'perlu_perbaikan') ?? selectedRequest}
            onBack={() => navigate('history')}
            onAppeal={() => navigate('appeal')}
            onReapply={() => navigate('request-docs')}
          />
        )}
        {screen === 'confirm-receipt' && selectedRequest && (
          <ConfirmReceiptScreen
            request={selectedRequest}
            forceValidationError={simFlag === 'confirm-err'}
            onClearError={() => setSimFlag(null)}
            onBack={() => navigate('track')}
            onComplete={handleCompleteReceipt}
          />
        )}
        {screen === 'confirm-done' && selectedRequest && (
          <ConfirmDoneScreen request={selectedRequest} onNavigate={(s) => navigate(s)} />
        )}
        {screen === 'appeal' && (
          <AppealScreen
            onBack={() => navigate('home')}
            onGoHistory={() => navigate('history')}
            onSubmitAppeal={async ({ reasonType, notes }) => {
              if (!getAuthToken()) return;
              const type =
                reasonType === 'darurat'
                  ? 'KEBUTUHAN_MENDESAK'
                  : reasonType === 'kendala'
                  ? 'KENDALA_PENYALURAN'
                  : 'PENOLAKAN_PENGAJUAN';
              const created = await asakitaApi.createAppeal({
                type,
                shipmentId:
                  type === 'KENDALA_PENYALURAN'
                    ? selectedRequest?.activeShipmentId ?? undefined
                    : undefined,
                body: notes,
              });
              return created.id;
            }}
          />
        )}
        {screen === 'profile' && (
          <ProfileScreen
            user={user}
            monthlyQuotaUsed={activeQuotaUsed}
            completedCount={completedCount}
            auditLogs={auditLogs}
            onToggleLargeText={async (largeTextMode) => {
              setUser((u) => ({ ...u, largeTextMode }));
              if (getAuthToken()) {
                try {
                  await asakitaApi.updateMe({ textScale: largeTextMode ? 125 : 100 });
                } catch {
                  // ignore
                }
              }
            }}
            onOpenAuditHistory={async () => {
              if (!getAuthToken()) return;
              try {
                const items = await asakitaApi.fileAccessHistory();
                setAuditLogs(items.map(mapFileAccessToAuditLog));
              } catch {
                // ignore
              }
            }}
            onRequestDeletion={async () => {
              if (getAuthToken()) {
                await asakitaApi.requestDeletion();
              }
            }}
            onNavigate={(s) => navigate(s)}
            onLogout={() => void handleLogout()}
            onQuickApply={handleQuickApply}
          />
        )}
        {screen === 'edit-profile' && (
          <EditProfileScreen
            user={user}
            districts={districts}
            onSave={async (patch) => {
              if (getAuthToken()) {
                await asakitaApi.updateMe({
                  name: patch.fullName,
                  districtId: patch.districtId,
                });
              }
              setUser((u) => ({ ...u, ...patch }));
            }}
            onBack={() => navigate('profile')}
          />
        )}
        {screen === 'delete-done' && (
          <DeleteDoneScreen onBackHome={() => navigate('welcome')} />
        )}

        {/* FASE 2: DONATUR (4D) */}
        {screen === 'donor-home' && (
          <DonorHomeScreen
            user={user}
            cards={donorCards}
            donations={donations}
            forceAddModal={simFlag === 'donor-add'}
            onCloseAddModal={() => setSimFlag(null)}
            onSelectCard={(card) => setSelectedDonorCardId(card.id)}
            onStartGift={handleStartDonorGift}
            onNavigate={(s) => navigate(s)}
            onSwitchToReceiver={async () => {
              if (getAuthToken() && user.roles?.includes('CP')) {
                try {
                  await asakitaApi.setActiveRole('CP');
                  await refreshCpData(user.district);
                } catch {
                  // ignore
                }
              }
              navigate('home');
            }}
          />
        )}
        {screen === 'donor-form-goods' && (
          <DonorFormGoodsScreen
            draft={donorDraft}
            catalogItems={rawCatalog}
            districts={districts}
            photoFile={donorPhotoFile}
            onSelectPhoto={setDonorPhotoFile}
            onChange={(patch) => setDonorDraft((d) => ({ ...d, ...patch }))}
            onSwitchKind={handleStartDonorGift}
            onBack={() => navigate('donor-home')}
            onNext={() => navigate('donor-method')}
          />
        )}
        {screen === 'donor-form-food' && (
          <DonorFormFoodScreen
            draft={donorDraft}
            catalogItems={rawCatalog}
            districts={districts}
            onChange={(patch) => setDonorDraft((d) => ({ ...d, ...patch }))}
            onSwitchKind={handleStartDonorGift}
            forceSafetyModal={simFlag === 'donor-food-err'}
            onCloseSafetyModal={() => setSimFlag(null)}
            onBack={() => navigate('donor-home')}
            onNext={() => navigate('donor-method')}
          />
        )}
        {screen === 'donor-method' && (
          <DonorMethodScreen
            draft={donorDraft}
            onChange={(patch) => setDonorDraft((d) => ({ ...d, ...patch }))}
            onBack={() =>
              navigate(donorDraft.kind === 'barang' ? 'donor-form-goods' : 'donor-form-food')
            }
            onSubmit={handleSubmitDonation}
          />
        )}
        {screen === 'donor-submitted' && (
          <DonorSubmittedScreen
            donationCode={lastDonationCode}
            draft={donorDraft}
            onNavigate={(s) => navigate(s)}
          />
        )}
        {screen === 'donor-matching' && (
          <DonorMatchingListScreen
            cards={donorCards}
            onSelectCard={(card) => setSelectedDonorCardId(card.id)}
            onNavigate={(s) => navigate(s)}
            onQuickGift={() => navigate('donor-home', 'donor-add')}
          />
        )}
        {screen === 'donor-review' && selectedDonorCard && (
          <DonorReviewSitrScreen
            card={selectedDonorCard}
            forceConfirmModal={simFlag === 'donor-confirm'}
            onCloseConfirmModal={() => setSimFlag(null)}
            onBack={() => navigate('donor-matching')}
            onApprove={async (method) => {
              if (getAuthToken() && selectedDonorCard.matchId) {
                await asakitaApi.approveDonorMatch(selectedDonorCard.matchId, method, true);
                await refreshDonorData();
              } else {
                setDonorCards((prev) =>
                  prev.map((c) =>
                    c.id === selectedDonorCard.id ? { ...c, status: 'berjalan' } : c
                  )
                );
              }
              navigate('donor-contact');
            }}
            onReject={() => navigate('donor-reject')}
          />
        )}
        {screen === 'donor-reject' && selectedDonorCard && (
          <DonorRejectScreen
            card={selectedDonorCard}
            forceEmptyError={simFlag === 'donor-reject-err'}
            forceDoneModal={simFlag === 'donor-reject-done'}
            onClearFlags={() => setSimFlag(null)}
            onBack={() => navigate('donor-review')}
            onConfirmReject={async (reasonCode, note) => {
              if (getAuthToken() && selectedDonorCard.matchId) {
                await asakitaApi.rejectDonorMatch(
                  selectedDonorCard.matchId,
                  reasonCode,
                  note
                );
                await refreshDonorData();
              }
            }}
            onGoMatching={() => navigate('donor-matching')}
          />
        )}
        {screen === 'donor-contact' && (
          <DonorContactProofScreen
            card={selectedDonorCard}
            forcePhotoModal={simFlag === 'donor-photo-modal'}
            onClosePhotoModal={() => setSimFlag(null)}
            onBack={() => navigate('donor-matching')}
            onPickPhoto={(file) => {
              setDispatchProofFile(file ?? null);
              navigate('donor-photo-preview');
            }}
          />
        )}
        {screen === 'donor-photo-preview' && (
          <DonorPhotoPreviewScreen
            photoFile={dispatchProofFile}
            onBack={() => navigate('donor-contact')}
            onRetake={() => navigate('donor-contact', 'donor-photo-modal')}
            onSubmit={async () => {
              if (getAuthToken() && selectedDonorCard?.shipmentId) {
                const fileToUpload = dispatchProofFile ?? createSamplePngBlob();
                const ct =
                  dispatchProofFile?.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
                const uploaded = await uploadFileTwoStep({
                  file: fileToUpload,
                  contentType: ct,
                  kind: 'BUKTI_KIRIM',
                  subjectType: 'PENGIRIMAN',
                  subjectId: selectedDonorCard.shipmentId,
                });
                await asakitaApi.dispatchShipment(selectedDonorCard.shipmentId, [
                  uploaded.fileId,
                ]);
                await refreshDonorData();
              }
              navigate('donor-sent');
            }}
          />
        )}
        {screen === 'donor-sent' && selectedDonorCard && (
          <DonorSentScreen card={selectedDonorCard} onNavigate={(s) => navigate(s)} />
        )}
        {screen === 'donor-done' && selectedDonorCard && (
          <DonorDoneScreen
            card={donorCards.find((c) => c.status === 'selesai') ?? selectedDonorCard}
            onBackHome={() => navigate('donor-home')}
          />
        )}
        {screen === 'donor-profile' && (
          <DonorProfileScreen
            user={user}
            onToggleAnonymous={async (anonymousDonorMode) => {
              setUser((u) => ({ ...u, anonymousDonorMode }));
              if (getAuthToken()) {
                try {
                  await asakitaApi.updateDonorProfile({ isAnonymous: anonymousDonorMode });
                } catch {
                  // ignore
                }
              }
            }}
            onNavigate={(s) => navigate(s)}
            onLogout={() => void handleLogout()}
            onQuickGift={() => navigate('donor-home', 'donor-add')}
          />
        )}
        {screen === 'donor-pdp' && <DonorPdpScreen onBack={() => navigate('donor-profile')} />}
      </MobileFrame>

      <DemoToolkit
        currentScreen={screen}
        onJump={(target, flag) => {
          if (target === 'needs-revision') {
            const rev = requests.find((r) => r.status === 'perlu_perbaikan');
            if (rev) setSelectedRequestId(rev.id);
          }
          navigate(target, flag ?? null);
        }}
      />
    </div>
  );
}

export default App;
