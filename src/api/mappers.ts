import type {
  AidRequestListItemDto,
  CatalogItemDto,
  DonorMatchDto,
  MeDto,
  AdminAppealItemDto,
  AdminAuditLogRowDto,
  AdminQueueItemDto,
  FileAccessHistoryItemDto,
} from './asakitaApi';
import type {
  AidItem,
  AidRequest,
  AppealTicket,
  AuditLogEntry,
  DonorNeedCard,
  KycApplicant,
  RequestStatus,
  UrgencyLevel,
  UserProfile,
} from '../types/asakita';

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean).slice(0, 2);
  if (!parts.length) return 'A.K.';
  return parts.map((p) => p[0].toUpperCase() + '.').join('');
}

export function shortCode(prefix: string, uuid: string): string {
  return `#${prefix}-${uuid.slice(-4).toUpperCase()}`;
}

export function formatShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function mapBackendUrgency(u?: string | null): UrgencyLevel {
  if (u === 'MENDESAK') return 'Mendesak';
  if (u === 'MINGGU_INI') return 'Minggu ini' as UrgencyLevel; // falls back cleanly in UI
  return 'Reguler';
}

export function mapFrontendUrgency(u: UrgencyLevel): 'MENDESAK' | 'MINGGU_INI' | 'REGULER' {
  if (u === 'Mendesak') return 'MENDESAK';
  if (u === 'Mingguan') return 'MINGGU_INI';
  return 'REGULER';
}

export function mapBackendRequestStatus(
  status: string,
  displayStepNum?: number
): RequestStatus {
  switch (status) {
    case 'DIAJUKAN':
      return 'diajukan';
    case 'TERVERIFIKASI':
      return 'dikurasi';
    case 'DALAM_PROSES':
      return displayStepNum && displayStepNum >= 3 ? 'dikirim' : 'dikurasi';
    case 'TERPENUHI':
      return 'selesai';
    case 'PERLU_REVISI':
      return 'perlu_perbaikan';
    case 'DITOLAK':
    case 'DIBATALKAN':
      return 'ditolak';
    default:
      return 'diajukan';
  }
}

export function mapCatalogItem(dto: CatalogItemDto): AidItem {
  const lower = `${dto.id} ${dto.name} ${dto.category}`.toLowerCase();
  let iconType: AidItem['iconType'] = 'sembako';
  let category: AidItem['category'] = 'Barang';

  if (dto.kind === 'MAKANAN') {
    iconType = 'makanan';
    category = 'Pangan';
  } else if (lower.includes('bayi') || lower.includes('popok')) {
    iconType = 'bayi';
    category = 'Lansia & Anak';
  } else if (lower.includes('lansia')) {
    iconType = 'lansia';
    category = 'Lansia & Anak';
  } else if (lower.includes('buku') || lower.includes('anak')) {
    iconType = 'anak';
    category = 'Barang';
  } else if (lower.includes('sarung') || lower.includes('ibadah')) {
    iconType = 'ibadah';
    category = 'Barang';
  } else if (lower.includes('sembako') || lower.includes('beras')) {
    iconType = 'sembako';
    category = 'Pangan';
  }

  return {
    id: dto.id,
    name: dto.name,
    shortDesc: `${dto.category} • per ${dto.unit}`,
    detailDesc: `${dto.category} (satuan ${dto.unit})`,
    available: 10,
    category,
    contents: [`${dto.name} (${dto.unit})`, dto.category],
    iconType,
    unit: dto.unit,
    kind: dto.kind,
  };
}

export function mapMeToUserProfile(me: MeDto): UserProfile {
  const initials = initialsOf(me.name);
  const role: UserProfile['role'] =
    me.activeRole === 'ADMIN' || me.accountType === 'ADMIN'
      ? 'admin'
      : me.activeRole === 'DONATUR'
      ? 'donatur'
      : 'penerima';

  const districtName = me.district?.name ?? 'Cibiru, Bandung';
  const verified =
    role === 'donatur'
      ? me.donor?.verificationStatus === 'TERVERIFIKASI'
      : role === 'penerima'
      ? me.cpMembership?.status === 'TERVERIFIKASI' &&
        me.cpMembership?.organization?.status === 'TERVERIFIKASI'
      : true;

  return {
    id: me.id,
    fullName: me.name,
    initials,
    maskedSlug: `sitr.id/${initials.replace(/\./g, '').toLowerCase()}-${(me.district?.id ?? 'bandung').toLowerCase()}`,
    phone: me.phone,
    district: districtName,
    districtId: me.district?.id,
    role,
    roles: me.roles,
    activeBackendRole: me.activeRole,
    accountCode: shortCode('AKN', me.id),
    verifiedByCurator: verified,
    organizationId: me.cpMembership?.organization?.id,
    organizationName: me.cpMembership?.organization?.name,
    organizationStatus: me.cpMembership?.organization?.status,
    cpMembershipId: me.cpMembership?.id,
    donorVerificationStatus: me.donor?.verificationStatus,
    priorityScore: 80,
    anonymousDonorMode: me.donor?.isAnonymous ?? true,
    largeTextMode: me.textScale >= 125,
    stepUpRequired: me.accountType === 'ADMIN' && !me.stepUpSatisfied,
  };
}

export function mapAidRequestListItem(
  item: AidRequestListItemDto,
  district = 'Bandung'
): AidRequest {
  const mappedStatus = mapBackendRequestStatus(item.status, item.displayStep?.step);
  return {
    id: shortCode('PENG', item.id),
    backendId: item.id,
    backendStatus: item.status,
    unit: item.item.unit,
    version: item.version,
    activeShipmentId: item.activeShipmentId,
    qtyRequested: item.qtyRequested,
    qtyFulfilled: item.qtyFulfilled,
    sDisplay: item.sDisplay,
    itemId: item.item.name.toLowerCase(),
    itemName: item.item.name,
    subtitle: `${item.qtyRequested} ${item.item.unit} • ${item.displayStep?.label ?? item.status}`,
    status: mappedStatus,
    statusLabel: item.displayStep?.label ?? item.status,
    date: formatShortDate(item.createdAt),
    familyCount: item.qtyRequested,
    urgency: item.urgency === 'MENDESAK' ? 'Mendesak' : item.urgency === 'MINGGU_INI' ? 'Mingguan' : 'Reguler',
    reason: item.displayStep?.label ?? 'Pengajuan kebutuhan organisasi',
    pickupMethod: 'masjid',
    pickupLabel: 'Sesuai Penyaluran',
    district,
    items: [`${item.qtyRequested} ${item.item.unit} ${item.item.name}`],
  };
}

export function mapDonorMatchToCard(m: DonorMatchDto): DonorNeedCard {
  const status: DonorNeedCard['status'] =
    m.status === 'DICOCOKKAN'
      ? 'menunggu'
      : m.status === 'DISETUJUI_DONATUR'
      ? 'berjalan'
      : 'selesai';
  const score = m.sDisplay ?? 80;
  return {
    id: m.matchId,
    matchId: m.matchId,
    donationId: m.donationId,
    shipmentId: m.shipmentId,
    deliveryMethod: m.deliveryMethod,
    code: shortCode('MTCH', m.matchId),
    hibahCode: shortCode('HIB', m.donationId),
    initials: m.recipient.category,
    district: m.recipient.districtName,
    distanceKm: m.recipient.distanceKm ? `${m.recipient.distanceKm} km` : '—',
    category: m.recipient.category,
    itemName: `${m.item.name} (${m.qtyAllocated} ${m.item.unit})`,
    familyCount: m.recipient.beneficiaries,
    urgency: m.recipient.urgencyLabel === 'Mendesak' ? 'Mendesak' : m.recipient.urgencyLabel === 'Reguler' ? 'Reguler' : 'Mingguan',
    summary:
      status === 'menunggu'
        ? `${m.item.name} • Tinjau hasil matching`
        : status === 'berjalan'
        ? `${m.item.name} • ${m.deliveryMethod ?? 'Diproses'}`
        : `${m.item.name} • Selesai`,
    pickupLabel: m.deliveryMethod === 'METODE_1' ? 'Metode 1 (Donatur)' : 'Metode 2 (ASA KITA)',
    score,
    scoreBreakdown: {
      u: score,
      k: Math.min(100, score + 2),
      l: Math.max(50, score - 5),
      p: Math.max(50, score - 2),
    },
    curationReason: m.recipient.reasonText || 'Dikurasi & dicocokkan oleh Admin ASA KITA.',
    status,
  };
}

export function mapQueueItemToKyc(
  q: AdminQueueItemDto,
  type: 'DONATUR' | 'ORGANISASI' | 'CP'
): KycApplicant {
  return {
    id: shortCode(type === 'DONATUR' ? 'DON' : type === 'CP' ? 'CP' : 'ORG', q.id),
    backendType: type,
    backendId: q.id,
    fullName: q.label,
    initials: initialsOf(q.label),
    role: type === 'DONATUR' ? 'donatur' : 'penerima',
    phone: '-',
    district: String(q.extra?.districtId ?? 'Bandung'),
    docType:
      type === 'DONATUR'
        ? 'Profil Donatur / KTP'
        : type === 'ORGANISASI'
        ? 'DOK_ORGANISASI'
        : 'KTP + SURAT_CP',
    submittedAt: formatShortDate(q.waitingSince),
    status:
      q.status === 'TERVERIFIKASI'
        ? 'disetujui'
        : q.status === 'PERLU_REVISI'
        ? 'perbaikan'
        : 'menunggu',
  };
}

export function mapAppealToTicket(a: AdminAppealItemDto): AppealTicket {
  return {
    id: shortCode('BND', a.id),
    backendId: a.id,
    version: a.version,
    reviewerAdminId: a.reviewerAdminId,
    type: a.type === 'KEBUTUHAN_MENDESAK' ? 'banding' : 'banding',
    refCode: shortCode(a.subjectType.slice(0, 3), a.subjectId),
    applicantInitials: a.subjectType,
    district: a.type,
    reason: `Banding ${a.type} • Status ${a.status}${a.awaitingReviewer ? ' (Menunggu peninjau independen)' : ''}`,
    attachment: a.decisionId ? `Keputusan ${shortCode('DEC', a.decisionId)}` : 'Dokumen pendukung',
    slaRemaining: a.status === 'DIAJUKAN' || a.status === 'DITINJAU' ? 'SLA 48 Jam' : a.status,
    status:
      a.status === 'DITERIMA' ? 'disetujui' : a.status === 'DITOLAK' ? 'ditolak' : 'menunggu',
  };
}

export function mapAuditLogRow(row: AdminAuditLogRowDto): AuditLogEntry {
  return {
    id: String(row.id),
    title: `${row.actionCode} • ${row.objectType}`,
    description: `${row.actor.name ?? row.actor.role} (${(row.actor.pseudonym ?? 'sistem').slice(0, 8)}…) • ${
      row.oldStatus ?? '-'
    } → ${row.newStatus ?? '-'}${row.reasonCode ? ` • ${row.reasonCode}` : ''}`,
    timestamp: formatShortDate(row.at),
    tone: row.actionCode.includes('VERIFIED') || row.actionCode.includes('APPROVED')
      ? 'green'
      : row.actionCode.includes('FILE') || row.actionCode.includes('IDENTITY')
      ? 'blue'
      : 'slate',
  };
}

export function mapFileAccessToAuditLog(item: FileAccessHistoryItemDto, idx: number): AuditLogEntry {
  return {
    id: `fah-${idx}-${item.at}`,
    title: `${item.fileKind} diakses (${item.accessorRole})`,
    description: `Tujuan: ${item.purposeCategory}`,
    timestamp: formatShortDate(item.at),
    tone: 'blue',
  };
}
