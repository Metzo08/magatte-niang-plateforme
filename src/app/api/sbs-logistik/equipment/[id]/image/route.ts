import { NextRequest } from 'next/server';
import prisma from '@/lib/db';
import { buildBinaryImageResponse } from '@/lib/binaryImageResponse';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const rows = await prisma.$queryRaw<Array<{ img: string | null }>>`
      SELECT "imageUrl" AS img
      FROM "LogistikEquipment"
      WHERE "id" = ${id}
      LIMIT 1
    `;
    return buildBinaryImageResponse(rows[0]?.img, request.url);
  } catch (error) {
    console.error('[Logistik Equipment Image GET Error]:', error);
    return new Response('Error serving image', { status: 500 });
  }
}
