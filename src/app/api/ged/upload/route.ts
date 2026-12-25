import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { isHetznerConfigured, uploadToHetznerBX21 } from '@/lib/hetznerStorageBox';
import { getEntityStorageQuota } from '@/lib/storageQuotas';

const ALLOWED_EXTENSIONS = new Set([
  'pdf',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'csv',
  'jpg',
  'jpeg',
  'png',
  'webp',
  'dwg',
  'dxf',
  'ifc',
  'zip',
]);

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get('file');
    const entityId = String(formData.get('entityId') || 'sbs-group').trim();
    const category = String(formData.get('category') || 'dao').trim();

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json({ error: 'Fichier requis.' }, { status: 400 });
    }

    const origName = (file as File).name || 'document.bin';
    const ext = origName.split('.').pop()?.toLowerCase() || '';
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return NextResponse.json(
        { error: 'Format non autorisé. Formats acceptés : PDF, Word, Excel, images, DWG, IFC, ZIP.' },
        { status: 400 }
      );
    }

    const maxBytes = 50 * 1024 * 1024; // 50 Mo par fichier via API Web
    if (file.size > maxBytes) {
      return NextResponse.json(
        { error: 'Fichier trop volumineux (max 50 Mo par envoi Web).' },
        { status: 413 }
      );
    }

    const buf = Buffer.from(await file.arrayBuffer());
    const safeFileName = `${crypto.randomUUID()}.${ext}`;
    const quota = getEntityStorageQuota(entityId);

    if (!isHetznerConfigured()) {
      return NextResponse.json(
        {
          ready: false,
          provider: 'hetzner-bx21-webdav',
          entityId: quota.entityId,
          quotaLabel: quota.quotaLabel,
          message:
            'Connecteur Hetzner BX21 prêt : renseignez HETZNER_WEBDAV_URL, HETZNER_WEBDAV_USER et HETZNER_WEBDAV_PASS dans les variables d’environnement du serveur pour activer le stockage 5 To.',
        },
        { status: 503 }
      );
    }

    const result = await uploadToHetznerBX21({
      entityId: quota.entityId,
      category,
      fileName: safeFileName,
      buffer: buf,
      contentType: file.type || 'application/octet-stream',
    });

    return NextResponse.json(
      {
        ok: true,
        ...result,
        originalName: origName,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('[api/ged/upload] error:', err);
    return NextResponse.json(
      { error: 'Erreur lors de l’envoi vers Hetzner Storage Box BX21.' },
      { status: 500 }
    );
  }
}
