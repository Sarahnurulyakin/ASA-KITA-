export interface ApiPagination {
  nextCursor: string | null;
  limit: number;
}

export interface ApiMeta {
  requestId: string;
  pagination?: ApiPagination;
  unreadCount?: number;
}

export interface ApiSuccessEnvelope<T> {
  success: true;
  data: T;
  meta: ApiMeta;
}

export interface ApiErrorDetail {
  field?: string;
  message?: string;
  [key: string]: unknown;
}

export interface ApiErrorEnvelope {
  success: false;
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[] | Record<string, unknown> | null;
  };
  meta: ApiMeta;
}

/** Nama kolom BE → label yang dipahami pengguna, untuk galat validasi. */
const FIELD_LABELS: Record<string, string> = {
  name: 'nama',
  categoryCode: 'kategori',
  categoryOther: 'keterangan kategori',
  addressLine: 'alamat',
  districtId: 'kecamatan',
  description: 'deskripsi',
  positionTitle: 'jabatan',
  phone: 'nomor WhatsApp',
  password: 'kata sandi',
};

/** "Data yang dikirim tidak valid." → "... Periksa: alamat, keterangan kategori." */
function withFieldHint(message: string, details: unknown): string {
  if (!Array.isArray(details)) return message;
  const fields = [
    ...new Set(
      details
        .map((d) => (d && typeof d === 'object' ? String((d as { field?: unknown }).field ?? '') : ''))
        .filter(Boolean)
        .map((f) => FIELD_LABELS[f.split('.').pop() ?? f] ?? f)
    ),
  ];
  return fields.length ? `${message} Periksa: ${fields.join(', ')}.` : message;
}

export class ApiError extends Error {
  status: number;
  code: string;
  details: ApiErrorDetail[] | Record<string, unknown> | null | undefined;
  retryAfter?: number;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: ApiErrorDetail[] | Record<string, unknown> | null,
    retryAfter?: number
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.retryAfter = retryAfter;
  }
}

const TOKEN_STORAGE_KEY = 'asakita_session_token';
const ENV_BASE = (import.meta as unknown as { env?: Record<string, string | undefined> }).env
  ?.VITE_API_BASE_URL;

export const API_BASE_URL = (ENV_BASE || '/api/v1').replace(/\/+$/, '');

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

function getCookieValue(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export function newIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `idemp-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function normalizeIndoPhone(input: string): string {
  const digits = input.replace(/[^\d+]/g, '');
  if (digits.startsWith('+62')) return digits;
  if (digits.startsWith('62')) return `+${digits}`;
  if (digits.startsWith('0')) return `+62${digits.slice(1)}`;
  return digits || input.trim();
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
  idempotencyKey?: string;
  skipIdempotency?: boolean;
  headers?: Record<string, string>;
}

export async function apiRequestWithMeta<T>(
  path: string,
  options: RequestOptions = {}
): Promise<{ data: T; meta: ApiMeta }> {
  const method = options.method ?? 'GET';
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  let url = `${API_BASE_URL}${normalizedPath}`;

  if (options.query) {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(options.query)) {
      if (v !== undefined && v !== null && v !== '') {
        params.set(k, String(v));
      }
    }
    const qs = params.toString();
    if (qs) url += `?${qs}`;
  }

  const headers: Record<string, string> = {
    ...(options.headers ?? {}),
  };

  const token = getAuthToken();
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (method !== 'GET') {
    const csrf = getCookieValue('asa_csrf');
    if (csrf) {
      headers['X-CSRF-Token'] = csrf;
    }
  }

  if ((method === 'POST' || method === 'PUT') && !options.skipIdempotency) {
    headers['Idempotency-Key'] = options.idempotencyKey ?? newIdempotencyKey();
  }

  let bodyInit: BodyInit | undefined;
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    bodyInit = JSON.stringify(options.body);
  }

  const res = await fetch(url, {
    method,
    headers,
    credentials: 'include',
    body: bodyInit,
  });

  if (res.status === 204) {
    return {
      data: undefined as T,
      meta: { requestId: res.headers.get('X-Request-Id') ?? '' },
    };
  }

  let json: ApiSuccessEnvelope<T> | ApiErrorEnvelope | null = null;
  try {
    json = (await res.json()) as ApiSuccessEnvelope<T> | ApiErrorEnvelope;
  } catch {
    json = null;
  }

  if (!res.ok || !json || !json.success) {
    const errBody = json && !json.success ? json.error : null;
    const retryAfterHeader = res.headers.get('Retry-After');
    const retryAfter = retryAfterHeader ? Number(retryAfterHeader) : undefined;
    throw new ApiError(
      res.status,
      errBody?.code ?? `HTTP_${res.status}`,
      withFieldHint(errBody?.message ?? `Permintaan gagal (${res.status})`, errBody?.details),
      errBody?.details,
      Number.isFinite(retryAfter) ? retryAfter : undefined
    );
  }

  return { data: json.data, meta: json.meta };
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const res = await apiRequestWithMeta<T>(path, options);
  return res.data;
}

export type FileKind =
  | 'KTP'
  | 'SURAT_CP'
  | 'DOK_ORGANISASI'
  | 'DOK_PENGAJUAN'
  | 'FOTO_HIBAH'
  | 'BUKTI_KIRIM'
  | 'BUKTI_TERIMA';

export type FileSubjectType = 'DONATUR' | 'ORGANISASI' | 'CP' | 'PENGIRIMAN';

export interface UploadIntentResponse {
  fileId: string;
  status: string;
  sensitivity: string;
  uploadVia: string;
  uploadMethod: string;
  uploadUrl: string;
  maxBytes: number;
  expiresAt: string;
}

export interface UploadContentResponse {
  fileId: string;
  status: string;
  sizeBytes: number;
  contentType: string;
  metadataStripped: boolean;
}

export async function uploadFileTwoStep(params: {
  file: Blob;
  contentType: 'image/jpeg' | 'image/png' | 'application/pdf';
  kind: FileKind;
  subjectType: FileSubjectType;
  subjectId: string;
}): Promise<UploadContentResponse> {
  const intent = await apiRequest<UploadIntentResponse>('/files/upload-intents', {
    method: 'POST',
    body: {
      kind: params.kind,
      subjectType: params.subjectType,
      subjectId: params.subjectId,
      contentType: params.contentType,
      sizeBytes: params.file.size,
    },
  });

  const headers: Record<string, string> = {
    'Content-Type': params.contentType,
  };
  const token = getAuthToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const csrf = getCookieValue('asa_csrf');
  if (csrf) headers['X-CSRF-Token'] = csrf;

  // Use same-origin proxy path for /files/:id/content so cookies + Vite proxy work cleanly
  const uploadPath = `${API_BASE_URL}/files/${intent.fileId}/content`;
  const res = await fetch(uploadPath, {
    method: 'PUT',
    headers,
    credentials: 'include',
    body: params.file,
  });

  const json = (await res.json()) as ApiSuccessEnvelope<UploadContentResponse> | ApiErrorEnvelope;
  if (!res.ok || !json || !json.success) {
    const err = json && !json.success ? json.error : null;
    throw new ApiError(res.status, err?.code ?? 'UPLOAD_FAILED', err?.message ?? 'Gagal mengunggah berkas.', err?.details);
  }
  return json.data;
}

/**
 * Create a valid minimal PNG blob in browser (for prototype/sample camera captures when user clicks quick-capture without picking a file).
 */
export function createSamplePngBlob(): Blob {
  // 1x1 transparent PNG bytes
  const bytes = new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
    0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
    0x89, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x44, 0x41,
    0x54, 0x78, 0x9c, 0x63, 0x60, 0xf8, 0xcf, 0xc0,
    0x00, 0x00, 0x03, 0x01, 0x01, 0x00, 0x18, 0xdd,
    0x8d, 0xb0, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45,
    0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
  ]);
  return new Blob([bytes], { type: 'image/png' });
}

export function createSamplePdfBlob(): Blob {
  const pdfText =
    '%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n';
  return new Blob([pdfText], { type: 'application/pdf' });
}
