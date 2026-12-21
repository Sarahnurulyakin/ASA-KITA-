export type UserRole = 'penerima' | 'donatur' | 'admin';

export type ScreenId =
  | 'splash'
  | 'onboarding-1'
  | 'onboarding-2'
  | 'onboarding-3'
  | 'welcome'
  | 'register'
  | 'otp'
  | 'kyc'
  | 'register-success'
  | 'login'
  | 'forgot-password'
  | 'forgot-done'
  | 'offline'
  | 'public-dashboard'
  // Fase 1: Penerima (3P)
  | 'home'
  | 'catalog'
  | 'request-detail'
  | 'request-docs'
  | 'request-preview'
  | 'request-submitted'
  | 'history'
  | 'track'
  | 'needs-revision'
  | 'confirm-receipt'
  | 'confirm-done'
  | 'appeal'
  | 'profile'
  | 'edit-profile'
  | 'org-members'
  | 'accept-invitation'
  | 'delete-done'
  // Fase 2: Donatur (4D)
  | 'donor-home'
  | 'donor-form-goods'
  | 'donor-form-food'
  | 'donor-method'
  | 'donor-submitted'
  | 'donor-matching'
  | 'donor-review'
  | 'donor-reject'
  | 'donor-contact'
  | 'donor-photo-preview'
  | 'donor-sent'
  | 'donor-done'
  | 'donor-profile'
  | 'donor-pdp'
  // Fase 3: Admin Kurator (Desktop)
  | 'admin';

export type AdminTab =
  | 'overview'
  | 'kyc'
  | 'curation'
  | 'matching'
  | 'appeals'
  | 'audit';

export type AidCategory = 'Semua' | 'Pangan' | 'Barang' | 'Lansia & Anak';

export type UrgencyLevel = 'Mendesak' | 'Mingguan' | 'Reguler';

export type PickupMethod = 'masjid' | 'kurir' | 'alamat';

export type RequestStatus =
  | 'diajukan'
  | 'dikurasi'
  | 'dikirim'
  | 'selesai'
  | 'perlu_perbaikan'
  | 'ditolak';

export interface AidItem {
  id: string;
  name: string;
  shortDesc: string;
  detailDesc: string;
  available: number;
  category: Exclude<AidCategory, 'Semua'>;
  contents: string[];
  iconType: 'sembako' | 'makanan' | 'lansia' | 'anak' | 'bayi' | 'ibadah';
  unit?: string;
  kind?: 'BARANG' | 'MAKANAN';
}

export interface CourierInfo {
  name: string;
  role: string;
  rating: number;
  vehicle: string;
  post: string;
  phone: string;
}

export interface PendingQuoteInfo {
  id: string;
  amount: number;
  courierService: string | null;
  paymentMode: 'BAYAR_DI_TUJUAN' | 'DIBAYAR_ORG_SAAT_PESAN';
  deadline: string;
  version: number;
}

export interface AidRequest {
  id: string;
  backendId?: string;
  /** Status asli dari BE (DIAJUKAN, TERVERIFIKASI, DALAM_PROSES, ...). */
  backendStatus?: string;
  unit?: string;
  version?: number;
  activeShipmentId?: string | null;
  pendingQuote?: PendingQuoteInfo | null;
  lastDecisionId?: string | null;
  qtyRequested?: number;
  qtyFulfilled?: number;
  sDisplay?: number | null;
  itemId: string;
  itemName: string;
  subtitle: string;
  status: RequestStatus;
  statusLabel: string;
  date: string;
  familyCount: number;
  urgency: UrgencyLevel;
  reason: string;
  pickupMethod: PickupMethod;
  pickupLabel: string;
  district: string;
  items: string[];
  eta?: string;
  courier?: CourierInfo;
  curatorNote?: string;
  rating?: number;
  feedback?: string;
}

export interface UserProfile {
  id?: string;
  fullName: string;
  initials: string;
  maskedSlug: string;
  phone: string;
  district: string;
  districtId?: string;
  role: UserRole;
  roles?: ('DONATUR' | 'CP' | 'ADMIN')[];
  activeBackendRole?: 'DONATUR' | 'CP' | 'ADMIN' | null;
  accountCode: string;
  verifiedByCurator: boolean;
  organizationId?: string;
  organizationName?: string;
  organizationStatus?: string;
  cpMembershipId?: string;
  donorVerificationStatus?: string;
  priorityScore: number;
  anonymousDonorMode: boolean;
  largeTextMode: boolean;
  stepUpRequired?: boolean;
  stepUpChallengeId?: string | null;
}

export interface AuditLogEntry {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  tone: 'green' | 'blue' | 'slate';
}

export interface DonorNeedCard {
  id: string;
  matchId?: string;
  donationId?: string;
  shipmentId?: string | null;
  deliveryMethod?: 'METODE_1' | 'METODE_2' | null;
  code: string;
  hibahCode: string;
  initials: string;
  district: string;
  distanceKm: string;
  category: string;
  itemName: string;
  familyCount: number;
  urgency: UrgencyLevel;
  summary: string;
  pickupLabel: string;
  score: number;
  scoreBreakdown: {
    u: number;
    k: number;
    l: number;
    p: number;
  };
  curationReason: string;
  status: 'menunggu' | 'berjalan' | 'selesai';
  prayer?: string;
}

export interface DonorGiftDraft {
  kind: 'barang' | 'makanan';
  catalogItemId?: string;
  name: string;
  condition: string;
  qty: number;
  unit: string;
  district: string;
  districtId?: string;
  pickupAddress?: string;
  hoursRemaining: number;
  halalHygienic: boolean;
  sealed: boolean;
  method: 'kurir' | 'posko';
  schedule: string;
  guaranteed: boolean;
}

export interface KycApplicant {
  id: string;
  backendType?: 'DONATUR' | 'ORGANISASI' | 'CP' | 'PENGAJUAN' | 'HIBAH';
  backendId?: string;
  fullName: string;
  initials: string;
  role: 'penerima' | 'donatur';
  phone: string;
  district: string;
  docType: string;
  submittedAt: string;
  status: 'menunggu' | 'disetujui' | 'perbaikan';
  note?: string;
}

export interface AppealTicket {
  id: string;
  backendId?: string;
  version?: number;
  reviewerAdminId?: string | null;
  type: 'banding' | 'hapus_akun' | 'bias_br06';
  refCode: string;
  applicantInitials: string;
  district: string;
  reason: string;
  attachment: string;
  slaRemaining: string;
  status: 'menunggu' | 'disetujui' | 'ditolak';
}
