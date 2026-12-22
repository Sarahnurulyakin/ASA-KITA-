import { useCallback, useEffect, useState } from 'react';
import {
  asakitaApi,
  CatalogItemDto,
  DistrictDto,
  DonationListItemDto,
  MeDto,
  NotificationDto,
  OrgCategoryDto,
} from './api/asakitaApi';
import {
  getAuthToken,
  setAuthToken,
  uploadFileTwoStep,
} from './api/client';
import {
  mapAidRequestListItem,
  mapCatalogItem,
  mapDonorMatchToCard,
  mapFileAccessToAuditLog,
  mapFrontendUrgency,
  mapMeToUserProfile,
  shortCode,
} from './api/mappers';
import { DemoToolkit, SimFlag } from './components/DemoToolkit';
import { MobileFrame } from './components/ui/Primitives';
import { DevOtpInbox } from './components/DevOtpInbox';
import { AID_CATALOG, DEFAULT_DONOR_DRAFT, DEFAULT_USER } from './data/mockData';
import { AdminConsole } from './screens/AdminConsole';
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
import { AcceptInvitationScreen, OrgMembersScreen } from './screens/OrgMembersScreens';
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
  AuditLogEntry,
  DonorGiftDraft,
  DonorNeedCard,
  ScreenId,
  UserProfile,
  UserRole,
} from './types/asakita';

const INVITE_KEY = 'asakita_invite_token';

/** Tautan undangan CP: /undangan/<token>. Token disimpan di sessionStorage lalu URL dibersihkan. */
function captureInviteToken(): string | null {
  if (typeof window === 'undefined') return null;
  const m = window.location.pathname.match(/^\/undangan\/([^/?#]+)/i);
  if (m) {
    sessionStorage.setItem(INVITE_KEY, decodeURIComponent(m[1]));
    window.history.replaceState(null, '', '/');
  }
  return sessionStorage.getItem(INVITE_KEY);
}
const initialInviteToken = captureInviteToken();

function getInitialScreen(): ScreenId {
  if (initialInviteToken) return 'accept-invitation';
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
  const [inviteToken, setInviteToken] = useState<string | null>(initialInviteToken);
  const clearInvite = () => {
    sessionStorage.removeItem(INVITE_KEY);
    setInviteToken(null);
  };
  const [prevScreen, setPrevScreen] = useState<ScreenId>('welcome');
  const [simFlag, setSimFlag] = useState<SimFlag>(null);

  const [districts, setDistricts] = useState<DistrictDto[]>([]);
  const [rawCatalog, setRawCatalog] = useState<CatalogItemDto[]>([]);
  const [catalogItems, setCatalogItems] = useState<AidItem[]>(AID_CATALOG);
  const [orgCategories, setOrgCategories] = useState<OrgCategoryDto[]>([]);
  const [otpChallengeId, setOtpChallengeId] = useState<string | null>(null);

  const [user, setUser] = useState<UserProfile>(DEFAULT_USER);
  const [requests, setRequests] = useState<AidRequest[]>([]);
  const [orgQuotaActive, setOrgQuotaActive] = useState<number | null>(null);
  const [donations, setDonations] = useState<DonationListItemDto[]>([]);
  const [lastDonationCode, setLastDonationCode] = useState('#HIB-905');
  const [donorCards, setDonorCards] = useState<DonorNeedCard[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  // Sesi dipulihkan dari token di localStorage; /admin menunggu hasilnya sebelum memutuskan.
  const [sessionChecked, setSessionChecked] = useState(!getAuthToken());
  const [notifications, setNotifications] = useState<NotificationDto[]>([]);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);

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

  // Bila terisi, alur pengajuan sedang MEREVISI pengajuan lama (PUT), bukan membuat baru.
  const [revising, setRevising] = useState<{ backendId: string; version: number } | null>(null);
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
    ]).then(([, distRes, catRes, orgCatRes]) => {
      if (!active) return;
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

  const hydrateFromMe = useCallback(
    async (me: MeDto): Promise<UserRole> => {
      const profile = mapMeToUserProfile(me);
      setUser(profile);
      await refreshNotifications();
      if (profile.role === 'donatur') {
        await refreshDonorData();
      } else if (me.cpMembership) {
        await refreshCpData(profile.district);
      }
      return profile.role;
    },
    [refreshCpData, refreshDonorData, refreshNotifications]
  );

  // Restore existing session on load if token exists
  useEffect(() => {
    if (!getAuthToken()) return;
    asakitaApi
      .me()
      .then(async (me) => {
        const role = await hydrateFromMe(me);
        // Sesi masih aktif: lewati splash/onboarding/halaman masuk dan langsung ke beranda peran.
        const entryScreens: ScreenId[] = ['splash', 'onboarding-1', 'onboarding-2', 'onboarding-3', 'welcome', 'login'];
        setScreen((s) => (entryScreens.includes(s) ? (role === 'donatur' ? 'donor-home' : 'home') : s));
      })
      .catch(() => {
        setAuthToken(null);
      })
      .finally(() => setSessionChecked(true));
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

  // PWA: saat koneksi putus, tampilkan layar "Sinyal putus" (Admin tidak dialihkan agar konsol tetap terbuka).
  useEffect(() => {
    const goOffline = () => {
      if (screen === 'offline' || screen === 'admin') return;
      setPrevScreen(screen);
      setSimFlag(null);
      setScreen('offline');
    };
    if (!navigator.onLine) goOffline();
    window.addEventListener('offline', goOffline);
    return () => window.removeEventListener('offline', goOffline);
  }, [screen]);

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
    } else if (req.status === 'ditolak' && req.backendStatus !== 'DIBATALKAN') {
      // Pengajuan yang dibatalkan sendiri tidak bisa dibanding; tampilkan statusnya saja.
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
    setRevising(null);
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

      if (revising) {
        await asakitaApi.reviseAidRequest(revising.backendId, {
          catalogItemId: draft.item.id,
          qtyRequested: draft.qtyRequested ?? draft.familyCount,
          beneficiaries: draft.familyCount,
          vulnerableCount: draft.vulnerableCount ?? Math.max(0, draft.familyCount - 1),
          urgency: mapFrontendUrgency(draft.urgency),
          reasonText: draft.reason,
          honestyDeclared: true,
          attachmentFileIds,
          version: revising.version,
        });
        setSelectedRequestId(shortCode('PENG', revising.backendId));
        setRevising(null);
        await refreshCpData(user.district);
        navigate('request-submitted');
        return;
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

    throw new Error('Anda harus masuk sebagai CP organisasi untuk mengirim pengajuan.');
  };

  const handleCompleteReceipt = async (
    rating: number,
    feedback: string,
    photoFile: File | null,
    extra: { qtyOk: boolean; fitOk: boolean; qtyReceived: number }
  ) => {
    if (!getAuthToken() || !selectedRequest?.activeShipmentId) {
      throw new Error('Sesi berakhir atau pengiriman tidak ditemukan. Silakan masuk ulang.');
    }
    if (!photoFile) throw new Error('Foto bukti terima wajib diunggah.');
    {
      const shipmentId = selectedRequest.activeShipmentId;
      const ct = photoFile.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
      const uploaded = await uploadFileTwoStep({
        file: photoFile,
        contentType: ct,
        kind: 'BUKTI_TERIMA',
        subjectType: 'PENGIRIMAN',
        subjectId: shipmentId,
      });
      await asakitaApi.confirmReceipt(shipmentId, {
        photoFileIds: [uploaded.fileId],
        qtyOk: extra.qtyOk,
        fitOk: extra.fitOk,
        qtyReceived: extra.qtyReceived,
        rating,
        prayer: feedback.trim() || undefined,
        prayerPublic: feedback.trim() ? true : undefined,
      });
      await refreshCpData(user.district);
      navigate('confirm-done');
    }
  };

  const handleSubmitDonation = async () => {
    if (!getAuthToken() || !user.id) {
      throw new Error('Anda harus masuk sebagai Donatur untuk menawarkan hibah.');
    }
    if (!donorPhotoFile) throw new Error('Foto hibah wajib diunggah (minimal 1 foto).');
    {
      const ct = donorPhotoFile.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
      const uploaded = await uploadFileTwoStep({
        file: donorPhotoFile,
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
    if (!sessionChecked) {
      return <div className="min-h-[100dvh] flex items-center justify-center text-sm">Memeriksa sesi…</div>;
    }
    if (user.role !== 'admin' || !getAuthToken()) {
      // Tanpa sesi Admin, /admin selalu diarahkan ke halaman masuk.
      return (
        <div className="min-h-[100dvh] w-full flex items-center justify-center md:py-2">
          <MobileFrame darkStatusBar={false}>
            <div className="px-4 py-2 bg-[#FEF3C7] text-[#92400E] text-[11px] font-bold text-center shrink-0">
              Halaman Admin hanya untuk akun Admin. Silakan masuk dengan akun Admin.
            </div>
            <LoginScreen
              phone=""
              onLoginSubmit={async (loginPhone, password) => {
                const session = await asakitaApi.login(loginPhone, password);
                if (session.stepUpRequired && session.stepUpChallengeId) {
                  return { role: 'admin', stepUpRequired: true, stepUpChallengeId: session.stepUpChallengeId };
                }
                const me = await asakitaApi.me();
                const resolvedRole = await hydrateFromMe(me);
                return { role: resolvedRole, stepUpRequired: false };
              }}
              onStepUpSubmit={async (challengeId, code) => {
                await asakitaApi.stepUpVerify(challengeId, code);
                await hydrateFromMe(await asakitaApi.me());
              }}
              onLoginSuccess={(role) => {
                if (role !== 'admin') navigate(role === 'donatur' ? 'donor-home' : 'home');
              }}
              onNavigate={(s) => navigate(s)}
            />
          </MobileFrame>
          <DevOtpInbox />
        </div>
      );
    }
    return (
      <>
        <AdminConsole adminName={user.fullName} adminId={user.id} onLogout={() => void handleLogout()} />
        <DevOtpInbox corner="right" />
      </>
    );
  }

  return (
    <div className="min-h-[100dvh] w-full flex items-center justify-center md:py-2">
      <MobileFrame darkStatusBar={isDarkStatus}>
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
              navigate(inviteToken ? 'accept-invitation' : 'kyc');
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
                    categoryOther: payload.categoryOther,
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
              if (inviteToken && role !== 'admin') {
                navigate('accept-invitation');
              } else if (role === 'admin') {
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
            request={selectedRequest}
            onBack={() => navigate('history')}
            onAppeal={() => navigate('appeal')}
            onReapply={async () => {
              // Muat isi pengajuan lama ke formulir, lalu kirim sebagai revisi (status kembali DIAJUKAN).
              if (!selectedRequest.backendId) return;
              const d = await asakitaApi.getAidRequest(selectedRequest.backendId);
              setRevising({ backendId: d.id, version: d.version });
              setDraft((prev) => ({
                ...prev,
                item: catalogItems.find((c) => c.id === d.item.id) ?? prev.item,
                familyCount: d.beneficiaries,
                qtyRequested: d.qtyRequested,
                vulnerableCount: d.vulnerableCount,
                urgency: d.urgency === 'MENDESAK' ? 'Mendesak' : d.urgency === 'MINGGU_INI' ? 'Mingguan' : 'Reguler',
                reason: d.reasonText,
              }));
              navigate('request-detail');
            }}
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
        {screen === 'org-members' && (
          <OrgMembersScreen
            onBack={() => navigate('profile')}
            onCompleteDocs={() => navigate('accept-invitation')}
            onLeftOrganization={async () => {
              const me = await asakitaApi.me();
              await hydrateFromMe(me);
              navigate('home');
            }}
          />
        )}
        {screen === 'accept-invitation' && (inviteToken || getAuthToken()) && (
          <AcceptInvitationScreen
            token={inviteToken}
            onLogin={() => navigate('login')}
            onRegister={() => navigate('register')}
            onDismiss={() => {
              clearInvite();
              navigate(getAuthToken() ? (user.role === 'donatur' ? 'donor-home' : 'home') : 'welcome');
            }}
            onFinished={async () => {
              clearInvite();
              const me = await asakitaApi.me();
              await hydrateFromMe(me);
              navigate('home');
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
                if (!dispatchProofFile) throw new Error('Pilih foto bukti kirim terlebih dahulu.');
                const ct = dispatchProofFile.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
                const uploaded = await uploadFileTwoStep({
                  file: dispatchProofFile,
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

      <DevOtpInbox />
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
