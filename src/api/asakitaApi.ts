import { apiRequest, apiRequestWithMeta, normalizeIndoPhone, setAuthToken } from './client';

export interface DistrictDto {
  id: string;
  name: string;
  regency: string;
  centroidLat: string;
  centroidLng: string;
  isPilot: boolean;
}

export interface CatalogItemDto {
  id: string;
  name: string;
  kind: 'BARANG' | 'MAKANAN';
  category: string;
  unit: string;
}

export interface OrgCategoryDto {
  code: string;
  label: string;
}

export interface CourierServiceDto {
  id: string;
  name: string;
  type: 'KURIR_LOKAL' | 'LAYANAN_DARING' | 'RELAWAN';
  supportsCod: boolean;
}

export interface PublicMetricsDto {
  generatedAt: string;
  minCell: number;
  completedShipments: number | '<5';
  byCategory: { category: string; completed: number | '<5' }[];
  byDistrict: { districtId: string; districtName: string; completed: number | '<5' }[];
  month: {
    month: string;
    completed: number | '<5';
    onTargetRatio: string;
    medianHoursToMatch: string;
  };
  organizationNames?: string;
}

export interface OtpChallengeDto {
  otpChallengeId: string;
  expiresAt: string;
  resendAvailableAt?: string;
  digits?: number;
  maskedPhone?: string;
}

export interface SessionDto {
  token: string;
  csrfToken: string;
  expiresAt: string;
  roles: ('DONATUR' | 'CP' | 'ADMIN')[];
  activeRole: 'DONATUR' | 'CP' | 'ADMIN' | null;
  stepUpRequired: boolean;
  stepUpChallengeId: string | null;
  stepUpAt?: string;
}

export interface MeDto {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  accountType: 'USER' | 'ADMIN';
  status: string;
  district: { id: string; name: string } | null;
  textScale: number;
  deletionScheduledFor: string | null;
  createdAt: string;
  version: number;
  roles: ('DONATUR' | 'CP' | 'ADMIN')[];
  activeRole: 'DONATUR' | 'CP' | 'ADMIN' | null;
  stepUpSatisfied: boolean;
  donor: {
    verificationStatus: string;
    isAnonymous: boolean;
    displayName: string | null;
  } | null;
  cpMembership: {
    id: string;
    role: 'PRIMARY' | 'OPERATIONAL';
    status: string;
    permissions: string[];
    organization: {
      id: string;
      name: string;
      status: string;
    };
  } | null;
  admin: {
    permissions: string[];
  } | null;
  consent: {
    version: string;
    acceptedAt: string;
    currentVersion: string;
  } | null;
}

export interface OrganizationCurrentDto {
  id: string;
  name: string;
  category: { code: string; label: string; other: string | null };
  addressLine: string;
  district: { id: string; name: string };
  lat: string;
  lng: string;
  description: string;
  status: string;
  publicNameConsent: boolean;
  verifiedAt: string | null;
  version: number;
  quota: { active: number; limit: number };
  documents: { id: string; kind: string; contentType: string; uploadedAt: string }[];
  lastDecision: { decision: string; reasonCode: string | null; decidedAt: string } | null;
  myMembership: { id: string; role: string; status: string; permissions: string[] };
  /** Daftar CP. No. WA anggota lain hanya dikirim ke CP Utama. */
  members?: OrgMemberDto[];
}

export interface AidRequestListItemDto {
  id: string;
  item: { name: string; unit: string };
  qtyRequested: number;
  qtyFulfilled: number;
  urgency: 'MENDESAK' | 'MINGGU_INI' | 'REGULER';
  status: string;
  displayStep: { step: number; label: string; tone: string };
  sDisplay: number | null;
  activeShipmentId: string | null;
  createdAt: string;
  version: number;
}

export interface AidRequestDetailDto {
  id: string;
  organizationId: string;
  item: { id: string; name: string; unit: string };
  qtyRequested: number;
  qtyFulfilled: number;
  beneficiaries: number;
  vulnerableCount: number;
  vulnerableCountVerified: number | null;
  urgency: 'MENDESAK' | 'MINGGU_INI' | 'REGULER';
  urgencyVerified: string | null;
  reasonText: string;
  status: string;
  displayStep: { step: number; label: string; tone: string };
  score: { sStored: string; sDisplay: number } | null;
  activeShipmentId: string | null;
  firstVerifiedAt: string | null;
  attachments: { id: string; contentType: string; uploadedAt: string }[];
  lastDecision: {
    decision: string;
    reasonCode: string | null;
    decidedAt: string;
    appealWindowEndsAt: string | null;
  } | null;
  history: { from: string | null; to: string; code: string; at: string }[];
  createdAt: string;
  version: number;
}

export interface DonationListItemDto {
  id: string;
  item: { name: string; unit: string };
  kind: 'BARANG' | 'MAKANAN';
  status: string;
  qtyTotal: number;
  qtyDistributed: number;
  bestBefore: string | null;
  preferredMethod: 'METODE_1' | 'METODE_2';
  createdAt: string;
  version: number;
}

export interface DonorMatchDto {
  matchId: string;
  status: 'DICOCOKKAN' | 'DISETUJUI_DONATUR' | 'DITOLAK_DONATUR' | 'DIBATALKAN' | 'SELESAI';
  donationId: string;
  item: { name: string; unit: string };
  qtyAllocated: number;
  responseDeadline: string;
  deliveryMethod: 'METODE_1' | 'METODE_2' | null;
  recipient: {
    category: string;
    districtName: string;
    distanceKm: string | null;
    beneficiaries: number;
    urgencyLabel: string;
    reasonText: string;
  };
  sDisplay: number;
  shipmentId: string | null;
}

export interface ShipmentViewDto {
  id: string;
  /** Hanya untuk Admin. */
  proofs?: {
    fileId: string;
    kind: 'BUKTI_KIRIM' | 'BUKTI_TERIMA';
    contentType: string;
    status: string;
    uploadedAt: string;
    reuploadRequestedAt: string | null;
    reuploadReason: string | null;
    replacedByFileId: string | null;
    replacedAt: string | null;
  }[];
  /** CP (bukti terima) / Donatur (bukti kirim miliknya): foto yang diminta Admin untuk diunggah ulang. */
  proofRequests?: { fileId: string; kind: 'BUKTI_KIRIM' | 'BUKTI_TERIMA'; reason: string | null; requestedAt: string }[];
  status: string;
  displayStep: number;
  displayLabel: string;
  method: 'METODE_1' | 'METODE_2';
  item: { name: string; unit: string; qtyAllocated: number };
  pendingQuote: {
    id: string;
    amount: number;
    courierService: string | null;
    paymentMode: 'BAYAR_DI_TUJUAN' | 'DIBAYAR_ORG_SAAT_PESAN';
    status: string;
    deadline: string;
    version: number;
  } | null;
  approvedFee: number | null;
  paymentStatus: string | null;
  eta: string | null;
  pickupSchedule: string | null;
  dispatchedAt: string | null;
  receivedAt: string | null;
  completedAt: string | null;
  receipt: {
    qtyReceived: number;
    qtyOk: boolean;
    fitOk: boolean;
    rating: number | null;
    at: string;
  } | null;
  version: number;
  // Hanya untuk audiens Donatur/Admin
  quotes?: { id: string; amount: number; courierService: string | null; paymentMode: string; status: string; deadline: string; version: number }[];
  donationId?: string;
  matchId?: string;
  aidRequestId?: string;
  actualFee?: number | null;
  courierContact?: string | null;
  paidAmountReported?: number | null;
  donor?: { label: string };
  recipient?: {
    organizationName?: string;
    deliveryAddress?: string;
    category: string;
    districtName: string;
  };
  courier?: {
    name: string | null;
    trackingNo: string | null;
    bookingRef: string | null;
    bookedBy: string | null;
  };
}

export interface NotificationDto {
  id: string;
  eventCode: string;
  title: string;
  body: string;
  link: { type: string; id: string } | null;
  readAt: string | null;
  createdAt: string;
}

export interface FileAccessHistoryItemDto {
  at: string;
  accessorRole: string;
  purposeCategory: string;
  fileKind: string;
}

export interface AdminQueueItemDto {
  id: string;
  label: string;
  status: string;
  waitingSince: string;
  slaBreached: boolean;
  extra?: Record<string, unknown>;
}

export interface AdminSubjectDetailDto {
  type: string;
  id: string;
  status: string;
  version: number;
  data: Record<string, unknown>;
  checklist: {
    itemCode: string;
    label: string;
    rule: string;
    result: 'LOLOS' | 'GAGAL' | 'TIDAK_BERLAKU' | null;
    checkedAt: string | null;
  }[];
  files: { id: string; kind: string; sensitivity: string; contentType: string; created_at: string }[];
  decisions: { id: string; decision: string; reason_code: string | null; decided_at: string }[];
  history: { from_status: string | null; to_status: string; transition_code: string; at: string }[];
}

export interface AdminKpisDto {
  generatedAt: string;
  queues: Record<string, { waiting: number; slaBreached: number }>;
  slaHours: { verification: number; appeal: number };
  foodNearExpiry: { count: number; withinHours: number };
  activeBiasFlags: number;
  medianVerificationHours30d: { value: string | null; sample: number };
}

export interface AdminAidRequestRowDto {
  id: string;
  status: string;
  urgency: 'MENDESAK' | 'MINGGU_INI' | 'REGULER';
  qtyRequested: number;
  qtyFulfilled: number;
  organizationName: string;
  itemName: string;
  createdAt: string;
}

export interface AdminMatchRowDto {
  matchId: string;
  status: string;
  item: { name: string; unit: string };
  qtyAllocated: number;
  organizationName: string;
  districtName: string;
  donorLabel: string | null;
  donationId: string;
  aidRequestId: string;
  responseDeadline: string;
  createdAt: string;
}

export type AdminSearchType = 'PENGAJUAN' | 'HIBAH' | 'ORGANISASI' | 'MATCHING' | 'PENGIRIMAN' | 'BANDING' | 'CP' | 'DONATUR';
export interface AdminSearchHitDto {
  type: AdminSearchType;
  id: string;
  label: string;
  status: string;
  createdAt: string;
}

export interface AdminOrgMembersDto {
  id: string;
  name: string;
  status: string;
  districtName: string;
  members: {
    membershipId: string;
    name: string;
    role: 'PRIMARY' | 'OPERATIONAL';
    status: string;
    positionTitle: string | null;
    accountStatus: string | null;
  }[];
}

export interface AdminMatchQueueItemDto {
  donationId: string;
  item: string;
  kind: 'BARANG' | 'MAKANAN';
  qtyAvailable: number;
  bestBefore: string | null;
  verifiedAt: string | null;
  preferredMethod: 'METODE_1' | 'METODE_2';
  district: string;
}

export interface CandidateRunResultDto {
  candidateRunId: string;
  evaluatedAt: string;
  algorithmVersion: string;
  configVersion: number;
  validUntil: string;
  candidates: {
    rank: number;
    recommended: boolean;
    donationId: string;
    aidRequestId: string;
    organization: { category: string; districtName: string };
    distanceKm: string;
    allocationQty: number;
    score: {
      u: number;
      k: number;
      l: number;
      p: number;
      sExact: string;
      sStored: string;
      sDisplay: number;
      snapshotId: string;
    };
    explanation: string[];
  }[];
  excluded: {
    donationId: string;
    aidRequestId: string;
    failedFilters: string[];
    distanceKm: string;
  }[];
}

export interface AdminAppealItemDto {
  id: string;
  type: string;
  status: 'DIAJUKAN' | 'DITINJAU' | 'DITERIMA' | 'DITOLAK';
  subjectType: string;
  subjectId: string;
  decisionId: string | null;
  awaitingReviewer: boolean;
  reviewerAdminId: string | null;
  createdAt: string;
  version: number;
}

export interface AdminAuditLogRowDto {
  id: string;
  at: string;
  actor: { pseudonym: string | null; role: string | null; name?: string | null };
  actionCode: string;
  objectType: string;
  objectRef: string | null;
  oldStatus: string | null;
  newStatus: string | null;
  reasonCode: string | null;
  requestId: string | null;
  changeRef: string | null;
}

export interface AdminShipmentRowDto {
  id: string;
  status: string;
  method: 'METODE_1' | 'METODE_2';
  item: { name: string; unit: string; qtyAllocated: number };
  organizationName: string;
  donorLabel: string;
  updatedAt: string;
  createdAt: string;
}

export interface MyAppealDto {
  id: string;
  type: string;
  status: 'DIAJUKAN' | 'DITINJAU' | 'DITERIMA' | 'DITOLAK';
  subjectType: string;
  subjectId: string;
  decisionId: string | null;
  awaitingReviewer: boolean;
  decidedAt: string | null;
  createdAt: string;
  version: number;
}

export interface OrgMemberDto {
  membershipId: string;
  name: string | null;
  role: 'PRIMARY' | 'OPERATIONAL';
  status: string;
  positionTitle: string | null;
  permissions: string[];
  whatsapp?: string | null;
  inviteExpiresAt: string | null;
  version: number;
}

export type DelegablePermission = 'KELOLA_PENGAJUAN' | 'KELOLA_PENERIMAAN' | 'SETUJUI_ONGKIR';

export interface DevOtpMessageDto {
  to: string;
  template: string;
  code?: string;
  /** Hanya untuk UNDANGAN_CP: path tautan undangan, mis. /undangan/<token>. */
  link?: string;
  organization?: string;
  at: string;
}

export const asakitaApi = {
  // Health & Public
  health: () => apiRequest<{ status: string; db: string }>('/health'),
  publicMetrics: (month?: string) =>
    apiRequest<PublicMetricsDto>('/public/metrics', { query: month ? { month } : undefined }),

  // Master Data
  getDistricts: () => apiRequest<DistrictDto[]>('/master/districts'),
  getCatalogItems: () => apiRequest<CatalogItemDto[]>('/master/catalog-items'),
  getOrgCategories: () => apiRequest<OrgCategoryDto[]>('/master/org-categories'),
  getCourierServices: () => apiRequest<CourierServiceDto[]>('/master/courier-services'),

  // Auth
  register: (payload: {
    name: string;
    phone: string;
    districtId: string;
    password: string;
    ageConfirmed: boolean;
    consentVersion: string;
    email?: string;
  }) =>
    apiRequest<OtpChallengeDto>('/auth/register', {
      method: 'POST',
      skipIdempotency: true,
      body: { ...payload, phone: normalizeIndoPhone(payload.phone) },
    }),

  verifyOtp: async (otpChallengeId: string, code: string) => {
    const s = await apiRequest<SessionDto>('/auth/otp/verify', {
      method: 'POST',
      skipIdempotency: true,
      body: { otpChallengeId, code },
    });
    setAuthToken(s.token);
    return s;
  },

  resendOtp: (otpChallengeId: string) =>
    apiRequest<OtpChallengeDto>('/auth/otp/resend', {
      method: 'POST',
      skipIdempotency: true,
      body: { otpChallengeId },
    }),

  login: async (phone: string, password: string) => {
    const s = await apiRequest<SessionDto>('/auth/login', {
      method: 'POST',
      skipIdempotency: true,
      body: { phone: normalizeIndoPhone(phone), password },
    });
    setAuthToken(s.token);
    return s;
  },

  logout: async () => {
    try {
      await apiRequest<void>('/auth/logout', { method: 'POST', skipIdempotency: true });
    } finally {
      setAuthToken(null);
    }
  },

  passwordResetRequest: (phone: string) =>
    apiRequest<OtpChallengeDto>('/auth/password-reset/request', {
      method: 'POST',
      skipIdempotency: true,
      body: { phone: normalizeIndoPhone(phone) },
    }),

  passwordResetConfirm: (otpChallengeId: string, code: string, newPassword: string) =>
    apiRequest<void>('/auth/password-reset/confirm', {
      method: 'POST',
      skipIdempotency: true,
      body: { otpChallengeId, code, newPassword },
    }),

  stepUpRequest: () =>
    apiRequest<OtpChallengeDto>('/auth/step-up/request', {
      method: 'POST',
      skipIdempotency: true,
    }),

  stepUpVerify: async (otpChallengeId: string, code: string) => {
    const s = await apiRequest<SessionDto>('/auth/step-up', {
      method: 'POST',
      skipIdempotency: true,
      body: { otpChallengeId, code },
    });
    setAuthToken(s.token);
    return s;
  },

  // Me
  me: () => apiRequest<MeDto>('/me'),
  updateMe: (patch: { name?: string; districtId?: string; textScale?: number; email?: string }) =>
    apiRequest<{ updated: string[] }>('/me', { method: 'PATCH', body: patch }),
  setActiveRole: (role: 'DONATUR' | 'CP' | 'ADMIN') =>
    apiRequest<{ activeRole: string; roles: string[] }>('/me/active-role', {
      method: 'POST',
      skipIdempotency: true,
      body: { role },
    }),
  fileAccessHistory: () => apiRequest<FileAccessHistoryItemDto[]>('/me/file-access-history'),
  requestDeletion: () =>
    apiRequest<{ status: string; scheduledFor: string }>('/me/deletion-request', {
      method: 'POST',
      body: { confirmPhrase: 'HAPUS AKUN SAYA' },
    }),

  // Donor profile
  createDonorProfile: (payload: { isAnonymous: boolean; displayName?: string }) =>
    apiRequest<{ accountId: string; verificationStatus: string }>('/donor-profile', {
      method: 'POST',
      body: payload,
    }),
  getDonorProfile: () =>
    apiRequest<{
      accountId: string;
      verificationStatus: string;
      displayName: string | null;
      isAnonymous: boolean;
      ktpRequired: boolean;
      version: number;
    }>('/donor-profile'),
  updateDonorProfile: (patch: { isAnonymous?: boolean; displayName?: string }) =>
    apiRequest('/donor-profile', { method: 'PATCH', body: patch }),

  // Organizations
  createOrganization: (payload: {
    name: string;
    categoryCode: string;
    categoryOther?: string;
    addressLine: string;
    districtId: string;
    lat: number;
    lng: number;
    description: string;
    publicNameConsent?: boolean;
    positionTitle?: string;
  }) =>
    apiRequest<{ organizationId: string; membershipId: string; status: string; version: number }>(
      '/organizations',
      { method: 'POST', body: payload }
    ),
  getCurrentOrganization: () => apiRequest<OrganizationCurrentDto>('/organizations/current'),
  submitCurrentOrganization: () =>
    apiRequest<{ organizationId: string; status: string; membershipStatus: string }>(
      '/organizations/current/submit',
      { method: 'POST' }
    ),

  // Aid Requests (CP)
  listAidRequests: async (status?: string) => {
    const res = await apiRequestWithMeta<{ items: AidRequestListItemDto[] } | AidRequestListItemDto[]>(
      '/aid-requests',
      { query: { limit: 50, status } }
    );
    return Array.isArray(res.data) ? res.data : res.data.items ?? [];
  },
  getAidRequest: (id: string) => apiRequest<AidRequestDetailDto>(`/aid-requests/${id}`),
  previewAidRequest: (payload: {
    catalogItemId: string;
    qtyRequested: number;
    beneficiaries: number;
    vulnerableCount: number;
    urgency: 'MENDESAK' | 'MINGGU_INI' | 'REGULER';
    reasonText: string;
  }) =>
    apiRequest<{
      donorCard: {
        item: { name: string; unit: string };
        qtyRequested: number;
        urgencyLabel: string;
        organization: { category: string; districtName: string };
        beneficiaries: number;
        reasonText: string;
      };
      indicativeScore: { sDisplay: number; note: string };
    }>('/aid-requests/preview', { method: 'POST', body: payload }),

  createAidRequest: (payload: {
    catalogItemId: string;
    qtyRequested: number;
    beneficiaries: number;
    vulnerableCount: number;
    urgency: 'MENDESAK' | 'MINGGU_INI' | 'REGULER';
    reasonText: string;
    honestyDeclared: true;
    attachmentFileIds?: string[];
  }) =>
    apiRequest<{
      id: string;
      status: string;
      displayStep: { step: number; label: string; tone: string };
      version: number;
      quota: { active: number; limit: number; exceptionAppealId: string | null };
    }>('/aid-requests', { method: 'POST', body: payload }),

  reviseAidRequest: (
    id: string,
    payload: {
      catalogItemId: string;
      qtyRequested: number;
      beneficiaries: number;
      vulnerableCount: number;
      urgency: 'MENDESAK' | 'MINGGU_INI' | 'REGULER';
      reasonText: string;
      honestyDeclared: true;
      attachmentFileIds?: string[];
      version: number;
    }
  ) => apiRequest(`/aid-requests/${id}`, { method: 'PUT', body: payload }),

  // Donations (Donor)
  listDonations: async () => {
    const res = await apiRequestWithMeta<{ items: DonationListItemDto[] } | DonationListItemDto[]>(
      '/donations',
      { query: { limit: 50 } }
    );
    return Array.isArray(res.data) ? res.data : res.data.items ?? [];
  },
  createDonation: (payload: {
    catalogItemId: string;
    qtyTotal: number;
    condition?: 'BARU' | 'LAYAK_PAKAI';
    isHalal?: boolean;
    isSealed?: boolean;
    bestBefore?: string;
    description?: string;
    readyFrom: string;
    readyUntil: string;
    preferredMethod: 'METODE_1' | 'METODE_2';
    pickup: { lat: number; lng: number; address: string; districtId: string };
    photoFileIds: string[];
    eligibilityDeclared: true;
  }) => apiRequest<{ id: string; status: string; version: number }>('/donations', { method: 'POST', body: payload }),

  // Donor Matching & Shipping
  listDonorMatches: () => apiRequest<DonorMatchDto[]>('/donor/matches'),
  approveDonorMatch: (
    matchId: string,
    deliveryMethod: 'METODE_1' | 'METODE_2',
    acknowledgedAnonymityWarning = true
  ) =>
    apiRequest<{
      matchId: string;
      status: string;
      deliveryMethod: 'METODE_1' | 'METODE_2';
      shipment: { id: string; status: string; detailsDeadline: string };
      recipient: Record<string, unknown>;
    }>(`/donor/matches/${matchId}/approve`, {
      method: 'POST',
      body: { deliveryMethod, acknowledgedAnonymityWarning },
    }),

  rejectDonorMatch: (
    matchId: string,
    reasonCode:
      | 'BARANG_TIDAK_TERSEDIA'
      | 'JARAK_TERLALU_JAUH'
      | 'WAKTU_TIDAK_SESUAI'
      | 'ONGKIR_ATAU_PENGIRIMAN'
      | 'LAINNYA',
    reasonText?: string
  ) =>
    apiRequest<{ matchId: string; status: string; biasFlagged: boolean }>(
      `/donor/matches/${matchId}/reject`,
      { method: 'POST', body: { reasonCode, reasonText } }
    ),

  setMethod1Details: (
    shipmentId: string,
    payload: {
      mode: 'ANTAR_SENDIRI' | 'KURIR_PIHAK_KETIGA';
      courierName?: string;
      trackingNo?: string;
      feeToOrg?: boolean;
      feeAmount?: number;
      feeBreakdown?: string;
      paymentMode?: 'BAYAR_DI_TUJUAN' | 'DIBAYAR_ORG_SAAT_PESAN';
      eta: string;
    }
  ) => apiRequest(`/donor/shipments/${shipmentId}/method1-details`, { method: 'PUT', body: payload }),

  // Shipments (Shared)
  getShipment: (shipmentId: string) => apiRequest<ShipmentViewDto>(`/shipments/${shipmentId}`),
  approveQuote: (shipmentId: string, quoteId: string, version: number) =>
    apiRequest(`/shipments/${shipmentId}/quotes/${quoteId}/approve`, {
      method: 'POST',
      body: { version },
    }),
  rejectQuote: (shipmentId: string, quoteId: string, reasonCode: string) =>
    apiRequest(`/shipments/${shipmentId}/quotes/${quoteId}/reject`, {
      method: 'POST',
      body: { reasonCode },
    }),
  dispatchShipment: (shipmentId: string, proofFileIds: string[], trackingNo?: string) =>
    apiRequest<{ id: string; status: string; dispatchedAt: string }>(
      `/shipments/${shipmentId}/dispatch`,
      { method: 'POST', body: { proofFileIds, trackingNo } }
    ),
  confirmReceipt: (
    shipmentId: string,
    payload: {
      photoFileIds: string[];
      qtyOk: boolean;
      fitOk: boolean;
      qtyReceived: number;
      rating?: number;
      prayer?: string;
      prayerPublic?: boolean;
    }
  ) =>
    apiRequest<{ id: string; status: string; qtyReceived: number; receivedAt: string }>(
      `/shipments/${shipmentId}/receipt`,
      { method: 'POST', body: payload }
    ),

  // Appeals & Notifications
  listAppeals: () => apiRequest<AdminAppealItemDto[]>('/appeals'),
  createAppeal: (payload: {
    type:
      | 'PENOLAKAN_DONATUR'
      | 'PENOLAKAN_ORGANISASI'
      | 'PENOLAKAN_CP'
      | 'PENOLAKAN_PENGAJUAN'
      | 'PENOLAKAN_HIBAH'
      | 'KEBUTUHAN_MENDESAK'
      | 'KENDALA_PENYALURAN';
    decisionId?: string;
    shipmentId?: string;
    body: string;
  }) => apiRequest<{ id: string; status: string }>('/appeals', { method: 'POST', body: payload }),

  listNotifications: () => apiRequestWithMeta<NotificationDto[]>('/notifications', { query: { limit: 20 } }),
  markNotificationRead: (id: string) => apiRequest(`/notifications/${id}/read`, { method: 'POST' }),

  // Files view-url
  getFileViewUrl: (
    fileId: string,
    purposeCode: 'VERIFIKASI' | 'BANDING' | 'INVESTIGASI' | 'PENGIRIMAN' | 'PEMILIK',
    purposeText?: string
  ) =>
    apiRequest<{ url: string; expiresAt: string; contentType: string; watermarked: boolean }>(
      `/files/${fileId}/view-url`,
      { query: { purposeCode, purposeText } }
    ),

  // Admin
  adminKpis: () => apiRequest<AdminKpisDto>('/admin/kpis'),
  adminQueue: (type: 'DONATUR' | 'ORGANISASI' | 'CP' | 'PENGAJUAN' | 'HIBAH') =>
    apiRequest<AdminQueueItemDto[]>(`/admin/queues/${type}`),
  adminSubject: (type: 'DONATUR' | 'ORGANISASI' | 'CP' | 'PENGAJUAN' | 'HIBAH', id: string) =>
    apiRequest<AdminSubjectDetailDto>(`/admin/subjects/${type}/${id}`),
  adminSaveChecklist: (
    type: 'DONATUR' | 'ORGANISASI' | 'CP' | 'PENGAJUAN' | 'HIBAH',
    id: string,
    items: { itemCode: string; result: 'LOLOS' | 'GAGAL' | 'TIDAK_BERLAKU'; note?: string }[]
  ) =>
    apiRequest<{ checklist: AdminSubjectDetailDto['checklist'] }>(
      `/admin/subjects/${type}/${id}/checklist`,
      { method: 'PUT', skipIdempotency: true, body: { items } }
    ),
  adminDecideSubject: (
    type: 'DONATUR' | 'ORGANISASI' | 'CP' | 'PENGAJUAN' | 'HIBAH',
    id: string,
    payload: {
      decision: 'TERVERIFIKASI' | 'PERLU_REVISI' | 'DITOLAK';
      reasonCode?: string;
      reasonText?: string;
      version?: number;
    }
  ) => apiRequest(`/admin/subjects/${type}/${id}/decision`, { method: 'POST', body: payload }),

  adminListAidRequests: async (status?: string) => {
    const res = await apiRequestWithMeta<{ items: AdminAidRequestRowDto[] } | AdminAidRequestRowDto[]>(
      '/admin/aid-requests',
      { query: { limit: 50, status } }
    );
    return Array.isArray(res.data) ? res.data : res.data.items ?? [];
  },
  adminCalibrateAidRequest: (
    id: string,
    payload: {
      urgencyVerified?: 'MENDESAK' | 'MINGGU_INI' | 'REGULER';
      vulnerableCountVerified?: number;
      reason: string;
      version?: number;
    }
  ) => apiRequest(`/admin/aid-requests/${id}/calibration`, { method: 'POST', body: payload }),

  adminMatchQueue: () => apiRequest<AdminMatchQueueItemDto[]>('/admin/match-queue'),
  adminCreateCandidateRun: (donationId: string) =>
    apiRequest<CandidateRunResultDto>('/admin/candidate-runs', {
      method: 'POST',
      body: { donationId },
    }),
  adminCreateMatch: (payload: {
    candidateRunId: string;
    donationId: string;
    aidRequestId: string;
    selectionReason?: string;
    checklist: { itemCode: string; result: 'LOLOS' | 'GAGAL' | 'TIDAK_BERLAKU' }[];
  }) => apiRequest('/admin/matches', { method: 'POST', body: payload }),

  adminAppeals: () => apiRequest<AdminAppealItemDto[]>('/admin/appeals'),
  adminClaimAppeal: (id: string) => apiRequest(`/admin/appeals/${id}/claim`, { method: 'POST' }),
  adminDecideAppeal: (id: string, decision: 'DITERIMA' | 'DITOLAK', reason: string, version?: number) =>
    apiRequest(`/admin/appeals/${id}/decision`, {
      method: 'POST',
      body: { decision, reason, version },
    }),

  adminAuditLog: async () => {
    const res = await apiRequestWithMeta<{ items: AdminAuditLogRowDto[] } | AdminAuditLogRowDto[]>(
      '/admin/audit-log',
      { query: { limit: 30 } }
    );
    return Array.isArray(res.data) ? res.data : res.data.items ?? [];
  },
  adminAuditIntegrityCheck: () =>
    apiRequest<{ ok: boolean; checked: number }>('/admin/audit-integrity-checks', { method: 'POST' }),
  adminSearch: (q: string) => apiRequest<AdminSearchHitDto[]>('/admin/search', { query: { q } }),
  adminMatches: (status = 'DICOCOKKAN') => apiRequest<AdminMatchRowDto[]>('/admin/matches', { query: { status } }),
  adminOrgMembers: (orgId: string) => apiRequest<AdminOrgMembersDto>(`/admin/organizations/${orgId}/members`),
  primaryTransfer: (targetMembershipId: string) =>
    apiRequest<{ organizationId: string; newPrimaryMembershipId: string; previousPrimaryMembershipId: string }>(
      '/organizations/current/primary-transfer',
      { method: 'POST', body: { targetMembershipId } }
    ),
  adminPrimaryTransfer: (orgId: string, targetMembershipId: string, reason: string) =>
    apiRequest(`/admin/organizations/${orgId}/primary-transfer`, { method: 'POST', body: { targetMembershipId, reason } }),

  // Admin — Pengiriman (tahap 5–6)
  adminShipments: (status?: string) =>
    apiRequest<AdminShipmentRowDto[]>('/admin/shipments', { query: status ? { status } : undefined }),
  adminMethod2Details: (
    shipmentId: string,
    payload: {
      courierServiceId: string;
      estimatedFee: number;
      paymentMode: 'BAYAR_DI_TUJUAN' | 'DIBAYAR_ORG_SAAT_PESAN';
      pickupSchedule: string;
      feeBreakdown?: string;
      version?: number;
    }
  ) => apiRequest(`/admin/shipments/${shipmentId}/method2-details`, { method: 'PUT', body: payload }),
  adminBooking: (
    shipmentId: string,
    payload: { bookingRef: string; courierName: string; courierContact: string; actualFee: number; trackingNo?: string }
  ) => apiRequest(`/admin/shipments/${shipmentId}/booking`, { method: 'POST', body: payload }),
  adminBookingCancel: (shipmentId: string, reasonCode: string) =>
    apiRequest(`/admin/shipments/${shipmentId}/booking-cancel`, { method: 'POST', body: { reasonCode } }),
  adminFailShipment: (shipmentId: string, reasonCode: string, itemStillAvailable: boolean) =>
    apiRequest(`/admin/shipments/${shipmentId}/fail`, { method: 'POST', body: { reasonCode, itemStillAvailable } }),
  adminCompleteShipment: (shipmentId: string, ckShp05: 'LOLOS' | 'GAGAL', note?: string) =>
    apiRequest(`/admin/shipments/${shipmentId}/complete`, { method: 'POST', body: { ckShp05, note } }),
  replaceProof: (shipmentId: string, oldFileId: string, newFileId: string) =>
    apiRequest(`/shipments/${shipmentId}/proofs/${oldFileId}/replacement`, { method: 'POST', body: { newFileId } }),
  adminReuploadRequest: (shipmentId: string, fileId: string, reason: string) =>
    apiRequest(`/admin/shipments/${shipmentId}/reupload-request`, { method: 'POST', body: { fileId, reason } }),
  adminCancelMatch: (matchId: string, reason: string) =>
    apiRequest(`/admin/matches/${matchId}/cancel`, { method: 'POST', body: { reason } }),

  // DEV ONLY — kotak masuk WA simulasi (404 di luar development)
  devOtpOutbox: () => apiRequest<DevOtpMessageDto[]>('/dev/otp-outbox'),

  cancelAidRequest: (id: string, reasonCode: string) =>
    apiRequest<{ id: string; status: string; cancelledMatch?: unknown }>(`/aid-requests/${id}/cancel`, {
      method: 'POST',
      body: { reasonCode },
    }),
  myAppeals: () => apiRequest<MyAppealDto[]>('/appeals'),

  // ---- Anggota organisasi (CP Utama & CP Operasional)
  inviteCp: (phone: string, positionTitle?: string) =>
    apiRequest<{ membershipId: string; status: string; inviteExpiresAt: string }>('/organizations/current/invitations', {
      method: 'POST',
      body: positionTitle ? { phone, positionTitle } : { phone },
    }),
  setCpPermissions: (membershipId: string, permissions: DelegablePermission[]) =>
    apiRequest<{ membershipId: string; permissions: string[] }>(`/organizations/current/members/${membershipId}/permissions`, {
      method: 'PUT',
      body: { permissions },
    }),
  deactivateCp: (membershipId: string | 'me', reasonCode: string) =>
    apiRequest<{ membershipId: string; status: string }>(`/organizations/current/members/${membershipId}/deactivate`, {
      method: 'POST',
      body: { reasonCode },
    }),
  submitMyMembership: () =>
    apiRequest<{ membershipId: string; status: string }>('/organizations/current/members/me/submit', { method: 'POST' }),
  acceptInvitation: (token: string) =>
    apiRequest<{ membershipId: string; organizationId: string; status: string; next?: string }>(
      `/invitations/${encodeURIComponent(token)}/accept`,
      { method: 'POST' }
    ),
};
