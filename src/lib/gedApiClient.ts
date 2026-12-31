/**
 * Client API GED Écosystème Magatte Niang (NestJS + PostgreSQL 17 + Hetzner BX21 5 To)
 * Gère automatiquement Access Token JWT, Refresh Token rotatif et détection hors-ligne.
 */

export const DEFAULT_GED_API_URL =
  (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_GED_API_URL) ||
  'https://ged-api.magatteniang-expert.sn';

const TOKEN_KEY = 'mn_ged_tokens_v1';
const API_URL_KEY = 'mn_ged_api_url_v1';

export type GedRole = 'DG' | 'ENTITY_ADMIN' | 'COLLABORATOR' | 'AUDITOR';

export interface GedUser {
  id: string;
  email: string;
  fullName: string;
  role: GedRole;
  entityId: string | null;
}

export interface GedEntitySummary {
  id: string;
  name: string;
  storageSubpath: string;
  description: string;
  quotaBytes: number;
  usedBytes: number;
  usagePercent: number;
  documentsCount: number;
}

export interface GedFolder {
  id: string;
  entity_id: string;
  parent_id: string | null;
  name: string;
  created_at: string;
}

export interface GedDocument {
  id: string;
  entity_id: string;
  folder_id: string | null;
  title: string;
  description: string;
  category: string;
  current_version: number;
  mime_type: string;
  original_name: string;
  size_bytes: number;
  created_at: string;
  updated_at: string;
  uploaded_by_name?: string;
}

export interface GedDocumentVersion {
  id: string;
  version_number: number;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  change_note: string;
  created_at: string;
  uploaded_by_name?: string;
}

export interface GedNotification {
  id: string;
  entity_id: string | null;
  level: 'INFO' | 'SUCCESS' | 'WARNING' | 'CRITICAL';
  title: string;
  body: string;
  is_read: boolean;
  created_at: string;
}

export interface GedAuditLog {
  id: number;
  actor_email: string | null;
  entity_id: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  ip_address: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

export function getGedApiUrl(): string {
  if (typeof window === 'undefined') return DEFAULT_GED_API_URL;
  return (localStorage.getItem(API_URL_KEY) || DEFAULT_GED_API_URL).replace(/\/+$/, '');
}

export function setGedApiUrl(url: string) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(API_URL_KEY, url.trim().replace(/\/+$/, ''));
  }
}

export function getStoredSession(): { accessToken: string; refreshToken: string; user: GedUser } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(TOKEN_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveStoredSession(session: { accessToken: string; refreshToken: string; user: GedUser } | null) {
  if (typeof window === 'undefined') return;
  if (!session) localStorage.removeItem(TOKEN_KEY);
  else localStorage.setItem(TOKEN_KEY, JSON.stringify(session));
}

export async function gedFetch(path: string, init: RequestInit = {}, retryRefresh = true): Promise<Response> {
  const baseUrl = getGedApiUrl();
  const session = getStoredSession();
  const headers = new Headers(init.headers || {});
  if (session?.accessToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${session.accessToken}`);
  }

  const res = await fetch(`${baseUrl}${path}`, { ...init, headers });

  if (res.status === 401 && retryRefresh && session?.refreshToken) {
    const refRes = await fetch(`${baseUrl}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: session.refreshToken }),
    });
    if (refRes.ok) {
      const next = await refRes.json();
      saveStoredSession(next);
      return gedFetch(path, init, false);
    } else {
      saveStoredSession(null);
    }
  }
  return res;
}

export function formatBytesFr(bytes: number): string {
  const b = Number(bytes) || 0;
  if (b < 1024) return `${b} o`;
  if (b < 1024 ** 2) return `${(b / 1024).toFixed(1)} Ko`;
  if (b < 1024 ** 3) return `${(b / 1024 ** 2).toFixed(2)} Mo`;
  if (b < 1024 ** 4) return `${(b / 1024 ** 3).toFixed(2)} Go`;
  return `${(b / 1024 ** 4).toFixed(2)} To`;
}
