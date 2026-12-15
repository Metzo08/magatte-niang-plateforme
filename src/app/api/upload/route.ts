import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import crypto from 'crypto';
import path from 'path';
import { requireAnyAdminAuth } from '@/lib/adminGuard';

export const dynamic = 'force-dynamic';

const MAX_BYTES = 5 * 1024 * 1024; // 5 Mo max
const DANGEROUS_PATTERNS = [
  /<\?php/i,
  /<script\b/i,
  /<svg\b/i,
  /<!doctype\s+html/i,
  /<html\b/i,
  /onerror\s*=/i,
  /onload\s*=/i,
  /javascript:/i,
];

function detectImageMagic(buf: Buffer): { mime: string; ext: string } | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { mime: 'image/jpeg', ext: '.jpg' };
  if (
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
    buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
  ) return { mime: 'image/png', ext: '.png' };
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
    return { mime: 'image/webp', ext: '.webp' };
  }
  const gif = buf.toString('ascii', 0, 6);
  if (gif === 'GIF87a' || gif === 'GIF89a') return { mime: 'image/gif', ext: '.gif' };
  return null;
}

export async function POST(req: NextRequest) {
  const denied = await requireAnyAdminAuth();
  if (denied) return denied;

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    if (!file) {
      return NextResponse.json({ error: 'Aucun fichier fourni.' }, { status: 400 });
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: 'Taille maximale dépassée (max 5 Mo).' },
        { status: 413 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // 1. Vérification stricte des magic bytes binaires (SVG et faux MIME rejetés)
    const detected = detectImageMagic(buffer);
    if (!detected) {
      return NextResponse.json(
        { error: 'Format rejeté : signature binaire non conforme (seuls JPEG, PNG, WEBP et GIF sont autorisés).' },
        { status: 400 }
      );
    }

    // 2. Protection anti-polyglot / XSS
    const latin1 = buffer.toString('latin1');
    for (const pat of DANGEROUS_PATTERNS) {
      if (pat.test(latin1)) {
        return NextResponse.json(
          { error: 'Contenu actif suspect détecté dans l’image (bloqué par la sécurité).' },
          { status: 400 }
        );
      }
    }

    // 3. Nom de fichier aléatoire UUID (jamais le nom client)
    const filename = `${crypto.randomUUID()}${detected.ext}`;

    // 1. Essai d'enregistrement disque + service dynamique /api/uploads/<filename>
    try {
      const uploadsDir = path.join(process.cwd(), 'public', 'images', 'uploads');
      await mkdir(uploadsDir, { recursive: true });
      const filePath = path.join(uploadsDir, filename);
      await writeFile(filePath, buffer);
      return NextResponse.json({
        success: true,
        url: `/api/uploads/${filename}`,
        filename,
        size: buffer.length,
      });
    } catch {
      // 2. Fallback serverless (filesystem lecture seule, ex: Vercel) -> data URI
      if (buffer.length > 2 * 1024 * 1024) {
        return NextResponse.json(
          { error: 'Image trop volumineuse pour le mode cloud sans disque (max 2 Mo).' },
          { status: 400 }
        );
      }
      const dataUrl = `data:${detected.mime};base64,${buffer.toString('base64')}`;
      return NextResponse.json({
        success: true,
        url: dataUrl,
        filename,
        size: buffer.length,
      });
    }
  } catch (err: any) {
    console.error('Image upload error:', err);
    return NextResponse.json(
      { error: "Erreur interne lors de l'enregistrement de l'image." },
      { status: 500 }
    );
  }
}
