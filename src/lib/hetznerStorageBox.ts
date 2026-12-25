/**
 * Connecteur WebDAV sécurisé pour Hetzner Storage Box BX21 (5 To mutualisés)
 * Architecture cloisonnée par entité : /<folderKey>/<category>/<yyyy-mm>/<uuid>.<ext>
 *
 * Variables d'environnement requises sur le serveur (Hostinger KVM 1 / Vercel) :
 * - HETZNER_WEBDAV_URL=https://uXXXXXX.your-storagebox.de
 * - HETZNER_WEBDAV_USER=uXXXXXX
 * - HETZNER_WEBDAV_PASS=...
 */

import { getEntityStorageQuota } from './storageQuotas';

export interface HetznerUploadResult {
  remotePath: string;
  entityId: string;
  quotaGB: number;
  sizeBytes: number;
  provider: 'hetzner-bx21-webdav';
}

function getHetznerAuthHeader(): { baseUrl: string; authHeader: string } | null {
  const baseUrl = (process.env.HETZNER_WEBDAV_URL || '').replace(/\/+$/, '');
  const user = (process.env.HETZNER_WEBDAV_USER || '').trim();
  const pass = (process.env.HETZNER_WEBDAV_PASS || '').trim();
  if (!baseUrl || !user || !pass) return null;
  const token = Buffer.from(`${user}:${pass}`, 'utf8').toString('base64');
  return { baseUrl, authHeader: `Basic ${token}` };
}

async function ensureWebDavDir(baseUrl: string, authHeader: string, dirPath: string): Promise<void> {
  const segments = dirPath.split('/').filter(Boolean);
  let current = '';
  for (const seg of segments) {
    current += `/${encodeURIComponent(seg)}`;
    await fetch(`${baseUrl}${current}`, {
      method: 'MKCOL',
      headers: { Authorization: authHeader },
    }).catch(() => {});
  }
}

export function isHetznerConfigured(): boolean {
  return Boolean(getHetznerAuthHeader());
}

export async function uploadToHetznerBX21(params: {
  entityId: string;
  category: string;
  fileName: string;
  buffer: Buffer;
  contentType: string;
}): Promise<HetznerUploadResult> {
  const creds = getHetznerAuthHeader();
  if (!creds) {
    throw new Error('Hetzner Storage Box BX21 non configuré (HETZNER_WEBDAV_URL/USER/PASS manquants).');
  }

  const quota = getEntityStorageQuota(params.entityId);
  const safeCat = params.category.toLowerCase().replace(/[^a-z0-9_-]/g, '-').slice(0, 40) || 'documents';
  const monthDir = new Date().toISOString().slice(0, 7);
  const dirPath = `ged-magatte-niang/${quota.folderKey}/${safeCat}/${monthDir}`;

  await ensureWebDavDir(creds.baseUrl, creds.authHeader, dirPath);

  const remotePath = `${dirPath}/${params.fileName}`;
  const putRes = await fetch(`${creds.baseUrl}/${remotePath}`, {
    method: 'PUT',
    headers: {
      Authorization: creds.authHeader,
      'Content-Type': params.contentType || 'application/octet-stream',
    },
    body: new Uint8Array(params.buffer),
  });

  if (!putRes.ok) {
    throw new Error(`Hetzner BX21 WebDAV HTTP ${putRes.status}`);
  }

  return {
    remotePath,
    entityId: quota.entityId,
    quotaGB: quota.quotaGB,
    sizeBytes: params.buffer.length,
    provider: 'hetzner-bx21-webdav',
  };
}
