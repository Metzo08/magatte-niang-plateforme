import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAnyAdminAuth } from '@/lib/adminGuard';
import { archiveToEntityGed } from '@/lib/gedAutoArchive';

// GET /api/lab-tests - Liste tous les essais labo
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    
    const where: any = {};
    
    if (category) {
      where.category = category;
    }
    
    const labTests = await prisma.labTest.findMany({
      where,
      orderBy: { code: 'asc' }
    });
    
    return NextResponse.json(labTests);
  } catch (error) {
    console.error('Erreur API lab-tests:', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

// POST /api/lab-tests - Créer un essai labo (réservé aux administrateurs)
export async function POST(request: Request) {
  const denied = await requireAnyAdminAuth();
  if (denied) return denied;
  try {
    const body = await request.json();
    
    const labTest = await prisma.labTest.create({
      data: {
        id: `test-${Date.now()}`,
        code: body.code,
        name: body.name,
        category: body.category,
        norm: body.norm,
        sampleRequired: body.sampleRequired,
        standardDelayDays: body.standardDelayDays,
        description: body.description,
        isAvailable: body.isAvailable ?? true
      }
    });
    
    await archiveToEntityGed({
      entityId: 'sbs-labo',
      kind: 'lab-test',
      reference: String(body.code || labTest.id),
      title: `Essai Laboratoire ${body.code || ''} - ${body.name || ''}`.trim(),
      category: 'Essai Géotechnique / Labo',
      source: 'api/lab-tests',
      fields: [
        ['Code essai', String(body.code || '')],
        ['Intitulé', String(body.name || '')],
        ['Catégorie', String(body.category || '')],
        ['Norme', String(body.norm || '')],
        ['Échantillon requis', String(body.sampleRequired || '')],
        ['Délai standard', `${body.standardDelayDays ?? ''} jours`],
        ['Description', String(body.description || '')],
      ],
    });

    return NextResponse.json(labTest, { status: 201 });
  } catch (error) {
    console.error('Erreur création essai labo:', error);
    return NextResponse.json({ error: 'Erreur lors de la création' }, { status: 500 });
  }
}