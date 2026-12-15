import { NextResponse } from 'next/server';
import {
  ENTITY_AUTH_MAP,
  getAuthenticatedEntityManager,
  getAuthenticatedSuperAdmin,
  ManagedEntityId,
} from '@/lib/entityAuth';
import { getAuthenticatedSbsManager } from '@/lib/sbsAuth';

/**
 * Vérifie que la requête provient d'un administrateur authentifié
 * (Super Admin, gestionnaire SBS Industrie ou gestionnaire d'une entité).
 * Retourne une NextResponse 401 si non authentifié, sinon null (autorisé).
 */
export async function requireAnyAdminAuth(): Promise<NextResponse | null> {
  const superAdmin = await getAuthenticatedSuperAdmin();
  if (superAdmin) return null;

  const sbsMgr = await getAuthenticatedSbsManager();
  if (sbsMgr) return null;

  for (const entityId of Object.keys(ENTITY_AUTH_MAP) as ManagedEntityId[]) {
    const mgr = await getAuthenticatedEntityManager(entityId);
    if (mgr) return null;
  }

  return NextResponse.json(
    { error: 'Authentification administrateur requise.' },
    { status: 401 }
  );
}
