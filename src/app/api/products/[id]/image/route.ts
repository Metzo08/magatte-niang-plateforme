import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const rawIdx = request.nextUrl.searchParams.get('i');
    const idx = Math.max(0, Number.parseInt(rawIdx || '0', 10) || 0);

    const rows = await prisma.$queryRaw<Array<{ img: string | null }>>`
      SELECT
        CASE
          WHEN jsonb_typeof("images") = 'array'
            THEN "images"->>CAST(${idx} AS INTEGER)
          ELSE NULL
        END AS img
      FROM "Product"
      WHERE "id" = ${id}
      LIMIT 1
    `;

    const img = rows[0]?.img;
    if (!img || typeof img !== 'string') {
      return new NextResponse('Image not found', { status: 404 });
    }

    if (!img.startsWith('data:')) {
      if (img.startsWith('http://') || img.startsWith('https://')) {
        return NextResponse.redirect(img, 302);
      }
      const targetUrl = new URL(img.startsWith('/') ? img : `/${img}`, request.url);
      return NextResponse.redirect(targetUrl, 302);
    }

    const commaIdx = img.indexOf(',');
    if (commaIdx === -1) {
      return new NextResponse('Invalid image data', { status: 400 });
    }

    const header = img.slice(5, commaIdx);
    const payload = img.slice(commaIdx + 1);
    const [mimePart, encoding] = header.split(';');
    const contentType = mimePart && mimePart.includes('/') ? mimePart : 'image/jpeg';

    const buf =
      encoding === 'base64'
        ? Buffer.from(payload, 'base64')
        : Buffer.from(decodeURIComponent(payload), 'utf8');

    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Length': String(buf.length),
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('[Product Image GET Error]:', error);
    return new NextResponse('Error serving image', { status: 500 });
  }
}
