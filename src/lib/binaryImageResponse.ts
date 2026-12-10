import { NextResponse } from 'next/server';

export function buildBinaryImageResponse(
  img: string | null | undefined,
  requestUrl: string
): NextResponse {
  if (!img || typeof img !== 'string') {
    return new NextResponse('Image not found', { status: 404 });
  }

  if (!img.startsWith('data:')) {
    if (img.startsWith('http://') || img.startsWith('https://')) {
      return NextResponse.redirect(img, 302);
    }
    const targetUrl = new URL(img.startsWith('/') ? img : `/${img}`, requestUrl);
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
}
