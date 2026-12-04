import prisma from '@/lib/db';

let schemaDone = false;
let schemaInFlight: Promise<void> | null = null;

const DDL_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS "Product" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ref" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "subCategory" TEXT NOT NULL,
    "brand" TEXT NOT NULL,
    "dimensions" TEXT NOT NULL,
    "material" TEXT NOT NULL,
    "finish" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "usage" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "packaging" TEXT NOT NULL,
    "origin" TEXT NOT NULL,
    "indicativePriceFCFA" DECIMAL(10, 2) NOT NULL,
    "isPriceVisible" BOOLEAN NOT NULL DEFAULT true,
    "availability" TEXT NOT NULL,
    "leadTime" TEXT NOT NULL,
    "images" JSONB NOT NULL,
    "specs" JSONB NOT NULL,
    "documents" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Product_ref_key" ON "Product"("ref")`,
  `CREATE INDEX IF NOT EXISTS "Product_category_idx" ON "Product"("category")`,
  `CREATE INDEX IF NOT EXISTS "Product_availability_idx" ON "Product"("availability")`,

  `CREATE TABLE IF NOT EXISTS "EntityManagerAccount" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "entityId" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "email" TEXT,
    "passwordHash" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "EntityManagerAccount_username_key" ON "EntityManagerAccount"("username")`,
  `CREATE INDEX IF NOT EXISTS "EntityManagerAccount_entityId_role_idx" ON "EntityManagerAccount"("entityId", "role")`,

  `CREATE TABLE IF NOT EXISTS "P2mClient" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "identifier" TEXT NOT NULL DEFAULT '',
    "fullName" TEXT NOT NULL,
    "company" TEXT NOT NULL DEFAULT '',
    "phone" TEXT NOT NULL,
    "email" TEXT NOT NULL DEFAULT '',
    "address" TEXT NOT NULL DEFAULT '',
    "city" TEXT NOT NULL DEFAULT 'Dakar',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "P2mClient_code_key" ON "P2mClient"("code")`,

  `CREATE TABLE IF NOT EXISTS "P2mNeedExpression" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "needNumber" TEXT NOT NULL,
    "clientName" TEXT NOT NULL,
    "company" TEXT NOT NULL DEFAULT '',
    "phone" TEXT NOT NULL,
    "email" TEXT NOT NULL DEFAULT '',
    "city" TEXT NOT NULL DEFAULT 'Dakar',
    "items" JSONB NOT NULL,
    "notes" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Nouveau',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "P2mNeedExpression_needNumber_key" ON "P2mNeedExpression"("needNumber")`,
  `CREATE INDEX IF NOT EXISTS "P2mNeedExpression_status_idx" ON "P2mNeedExpression"("status")`,

  `CREATE TABLE IF NOT EXISTS "P2mOrderInvoice" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "docNumber" TEXT NOT NULL,
    "docType" TEXT NOT NULL DEFAULT 'Devis',
    "clientCode" TEXT NOT NULL DEFAULT '',
    "clientName" TEXT NOT NULL,
    "clientCompany" TEXT NOT NULL DEFAULT '',
    "clientPhone" TEXT NOT NULL,
    "clientEmail" TEXT NOT NULL DEFAULT '',
    "items" JSONB NOT NULL,
    "subtotalHT" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "discountFCFA" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "taxRate" DOUBLE PRECISION NOT NULL DEFAULT 18,
    "totalTTC" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "amountPaidFCFA" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "paymentMethod" TEXT NOT NULL DEFAULT 'Wave',
    "paymentRef" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'Émise',
    "notes" TEXT,
    "updatedBy" TEXT NOT NULL DEFAULT 'p2m-gestionnaire',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "P2mOrderInvoice_docNumber_key" ON "P2mOrderInvoice"("docNumber")`,
  `CREATE INDEX IF NOT EXISTS "P2mOrderInvoice_docType_idx" ON "P2mOrderInvoice"("docType")`,
  `CREATE INDEX IF NOT EXISTS "P2mOrderInvoice_status_idx" ON "P2mOrderInvoice"("status")`,

  `CREATE TABLE IF NOT EXISTS "P2mAuditLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "action" TEXT NOT NULL,
    "actor" TEXT NOT NULL,
    "details" JSONB,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "P2mAuditLog_createdAt_idx" ON "P2mAuditLog"("createdAt")`,

  `CREATE TABLE IF NOT EXISTS "LogistikEquipment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "brand" TEXT NOT NULL DEFAULT 'Standard Industriel',
    "description" TEXT NOT NULL,
    "specs" TEXT NOT NULL,
    "usage" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "pageNumber" INTEGER NOT NULL DEFAULT 1,
    "dailyRateFCFA" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "isPriceVisible" BOOLEAN NOT NULL DEFAULT false,
    "availability" TEXT NOT NULL DEFAULT 'Disponible',
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "updatedBy" TEXT NOT NULL DEFAULT 'logistik-gestionnaire',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "LogistikEquipment_code_key" ON "LogistikEquipment"("code")`,
  `CREATE INDEX IF NOT EXISTS "LogistikEquipment_category_idx" ON "LogistikEquipment"("category")`,
  `CREATE INDEX IF NOT EXISTS "LogistikEquipment_brand_idx" ON "LogistikEquipment"("brand")`,
  `CREATE INDEX IF NOT EXISTS "LogistikEquipment_availability_idx" ON "LogistikEquipment"("availability")`,
  `CREATE INDEX IF NOT EXISTS "LogistikEquipment_isPublished_idx" ON "LogistikEquipment"("isPublished")`,

  `CREATE TABLE IF NOT EXISTS "LogistikClient" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "identifier" TEXT NOT NULL DEFAULT '',
    "fullName" TEXT NOT NULL,
    "company" TEXT NOT NULL DEFAULT '',
    "email" TEXT NOT NULL DEFAULT '',
    "phone" TEXT NOT NULL,
    "whatsapp" TEXT NOT NULL DEFAULT '',
    "address" TEXT NOT NULL DEFAULT '',
    "city" TEXT NOT NULL DEFAULT 'Dakar',
    "category" TEXT NOT NULL DEFAULT 'Entreprise BTP',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "LogistikClient_code_key" ON "LogistikClient"("code")`,
  `CREATE INDEX IF NOT EXISTS "LogistikClient_phone_idx" ON "LogistikClient"("phone")`,

  `CREATE TABLE IF NOT EXISTS "LogistikNeedExpression" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "needNumber" TEXT NOT NULL,
    "clientCode" TEXT,
    "clientName" TEXT NOT NULL,
    "company" TEXT NOT NULL DEFAULT '',
    "phone" TEXT NOT NULL,
    "whatsapp" TEXT NOT NULL DEFAULT '',
    "email" TEXT NOT NULL DEFAULT '',
    "siteLocation" TEXT NOT NULL DEFAULT 'Dakar',
    "startDate" TEXT NOT NULL DEFAULT '',
    "durationDays" INTEGER NOT NULL DEFAULT 1,
    "withOperator" BOOLEAN NOT NULL DEFAULT true,
    "urgency" TEXT NOT NULL DEFAULT 'Normale',
    "items" JSONB NOT NULL,
    "notes" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Nouveau',
    "source" TEXT NOT NULL DEFAULT 'Panier SBS Logistik',
    "convertedQuoteId" TEXT,
    "updatedBy" TEXT NOT NULL DEFAULT 'Système',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "LogistikNeedExpression_needNumber_key" ON "LogistikNeedExpression"("needNumber")`,
  `CREATE INDEX IF NOT EXISTS "LogistikNeedExpression_status_idx" ON "LogistikNeedExpression"("status")`,
  `CREATE INDEX IF NOT EXISTS "LogistikNeedExpression_createdAt_idx" ON "LogistikNeedExpression"("createdAt")`,

  `CREATE TABLE IF NOT EXISTS "LogistikQuote" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "quoteNumber" TEXT NOT NULL,
    "needId" TEXT,
    "clientId" TEXT,
    "clientCode" TEXT NOT NULL DEFAULT '',
    "clientName" TEXT NOT NULL,
    "clientCompany" TEXT NOT NULL DEFAULT '',
    "clientPhone" TEXT NOT NULL,
    "clientEmail" TEXT NOT NULL DEFAULT '',
    "clientAddress" TEXT NOT NULL DEFAULT 'Dakar',
    "items" JSONB NOT NULL,
    "transportFee" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "operatorFee" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "cautionAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "discountFCFA" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "subtotalHT" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "taxRate" DOUBLE PRECISION NOT NULL DEFAULT 18,
    "totalTTC" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'Brouillon',
    "validUntil" TEXT NOT NULL DEFAULT '',
    "notes" TEXT,
    "createdBy" TEXT NOT NULL DEFAULT 'logistik-gestionnaire',
    "updatedBy" TEXT NOT NULL DEFAULT 'logistik-gestionnaire',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "LogistikQuote_quoteNumber_key" ON "LogistikQuote"("quoteNumber")`,
  `CREATE INDEX IF NOT EXISTS "LogistikQuote_status_idx" ON "LogistikQuote"("status")`,
  `CREATE INDEX IF NOT EXISTS "LogistikQuote_clientId_idx" ON "LogistikQuote"("clientId")`,

  `CREATE TABLE IF NOT EXISTS "LogistikInvoice" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "invoiceNumber" TEXT NOT NULL,
    "quoteId" TEXT,
    "clientId" TEXT,
    "clientCode" TEXT NOT NULL DEFAULT '',
    "clientName" TEXT NOT NULL,
    "clientCompany" TEXT NOT NULL DEFAULT '',
    "clientPhone" TEXT NOT NULL,
    "clientEmail" TEXT NOT NULL DEFAULT '',
    "clientAddress" TEXT NOT NULL DEFAULT 'Dakar',
    "items" JSONB NOT NULL,
    "subtotalHT" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "taxRate" DOUBLE PRECISION NOT NULL DEFAULT 18,
    "totalTTC" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "amountPaidFCFA" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "balanceDueFCFA" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'Émise',
    "dueDate" TEXT NOT NULL DEFAULT '',
    "paymentToken" TEXT NOT NULL,
    "notes" TEXT,
    "updatedBy" TEXT NOT NULL DEFAULT 'logistik-gestionnaire',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "LogistikInvoice_invoiceNumber_key" ON "LogistikInvoice"("invoiceNumber")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "LogistikInvoice_paymentToken_key" ON "LogistikInvoice"("paymentToken")`,
  `CREATE INDEX IF NOT EXISTS "LogistikInvoice_status_idx" ON "LogistikInvoice"("status")`,
  `CREATE INDEX IF NOT EXISTS "LogistikInvoice_clientId_idx" ON "LogistikInvoice"("clientId")`,

  `CREATE TABLE IF NOT EXISTS "LogistikPayment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "paymentRef" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "invoiceNumber" TEXT NOT NULL,
    "clientName" TEXT NOT NULL,
    "method" TEXT NOT NULL,
    "channel" TEXT NOT NULL DEFAULT 'Paiement en ligne',
    "providerRef" TEXT NOT NULL DEFAULT '',
    "amountFCFA" DOUBLE PRECISION NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Validé',
    "paidAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "recordedBy" TEXT NOT NULL DEFAULT 'logistik-gestionnaire',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "LogistikPayment_paymentRef_key" ON "LogistikPayment"("paymentRef")`,
  `CREATE INDEX IF NOT EXISTS "LogistikPayment_invoiceId_idx" ON "LogistikPayment"("invoiceId")`,
  `CREATE INDEX IF NOT EXISTS "LogistikPayment_paidAt_idx" ON "LogistikPayment"("paidAt")`,

  `CREATE TABLE IF NOT EXISTS "LogistikAfterSalesLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ticketNumber" TEXT NOT NULL,
    "equipmentId" TEXT,
    "equipmentCode" TEXT NOT NULL,
    "equipmentTitle" TEXT NOT NULL,
    "equipmentBrand" TEXT NOT NULL DEFAULT '',
    "clientId" TEXT,
    "clientName" TEXT NOT NULL,
    "clientPhone" TEXT NOT NULL DEFAULT '',
    "type" TEXT NOT NULL DEFAULT 'Location active',
    "priority" TEXT NOT NULL DEFAULT 'Normale',
    "siteLocation" TEXT NOT NULL DEFAULT 'Dakar',
    "operatorName" TEXT NOT NULL DEFAULT '',
    "startDate" TEXT NOT NULL DEFAULT '',
    "expectedReturnDate" TEXT NOT NULL DEFAULT '',
    "actualReturnDate" TEXT NOT NULL DEFAULT '',
    "meterOut" TEXT NOT NULL DEFAULT '',
    "meterIn" TEXT NOT NULL DEFAULT '',
    "conditionNotes" TEXT NOT NULL DEFAULT '',
    "actionTaken" TEXT,
    "costFCFA" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'En cours',
    "updatedBy" TEXT NOT NULL DEFAULT 'logistik-gestionnaire',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "LogistikAfterSalesLog_ticketNumber_key" ON "LogistikAfterSalesLog"("ticketNumber")`,
  `CREATE INDEX IF NOT EXISTS "LogistikAfterSalesLog_status_idx" ON "LogistikAfterSalesLog"("status")`,
  `CREATE INDEX IF NOT EXISTS "LogistikAfterSalesLog_equipmentCode_idx" ON "LogistikAfterSalesLog"("equipmentCode")`,

  `CREATE TABLE IF NOT EXISTS "LogistikAuditLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "action" TEXT NOT NULL,
    "actor" TEXT NOT NULL,
    "details" JSONB,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "LogistikAuditLog_createdAt_idx" ON "LogistikAuditLog"("createdAt")`,

  `CREATE TABLE IF NOT EXISTS "SbsManagerAccount" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "username" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "email" TEXT,
    "passwordHash" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'SBS_INDUSTRIES_MANAGER',
    "entityId" TEXT NOT NULL DEFAULT 'sbs-industries',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "SbsManagerAccount_username_key" ON "SbsManagerAccount"("username")`,
  `CREATE INDEX IF NOT EXISTS "SbsManagerAccount_entityId_role_idx" ON "SbsManagerAccount"("entityId", "role")`,

  `CREATE TABLE IF NOT EXISTS "SbsFactoryConfig" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'default',
    "companyName" TEXT NOT NULL DEFAULT 'SBS INDUSTRIE',
    "phone" TEXT NOT NULL DEFAULT '77 566 48 06',
    "whatsapp" TEXT NOT NULL DEFAULT '+221 77 566 48 06',
    "address" TEXT NOT NULL DEFAULT 'Rufisque route national en face Avisen',
    "deliveryZone" TEXT NOT NULL DEFAULT 'Livraison partout à Dakar',
    "rawMaterials" JSONB NOT NULL,
    "wheelbarrowVolumeL" DOUBLE PRECISION NOT NULL DEFAULT 60,
    "freshConcreteDensityKgM3" DOUBLE PRECISION NOT NULL DEFAULT 2300,
    "fixedCharges" JSONB NOT NULL,
    "depreciations" JSONB NOT NULL,
    "fixedPayroll" JSONB NOT NULL,
    "modPerCementTonFCFA" DOUBLE PRECISION NOT NULL DEFAULT 30000,
    "electricityRatePercent" DOUBLE PRECISION NOT NULL DEFAULT 5,
    "tvaRatePercent" DOUBLE PRECISION NOT NULL DEFAULT 18,
    "kpiTargets" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS "SbsProduct" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "family" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "dimensions" TEXT NOT NULL,
    "lengthCm" DOUBLE PRECISION,
    "widthCm" DOUBLE PRECISION,
    "heightCm" DOUBLE PRECISION,
    "unit" TEXT NOT NULL DEFAULT 'pièce',
    "sellingPriceFCFA" DOUBLE PRECISION NOT NULL,
    "priceMaxFCFA" DOUBLE PRECISION,
    "isPriceVisible" BOOLEAN NOT NULL DEFAULT true,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "availability" TEXT NOT NULL DEFAULT 'En stock',
    "isRental" BOOLEAN NOT NULL DEFAULT false,
    "imageUrl" TEXT,
    "description" TEXT,
    "hasFormulation" BOOLEAN NOT NULL DEFAULT false,
    "isSolidBlock" BOOLEAN NOT NULL DEFAULT false,
    "gravier38Brouettes" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "gravier03Brouettes" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "sableBrouettes" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "eauLitres" DOUBLE PRECISION NOT NULL DEFAULT 20,
    "rendementPerSac" DOUBLE PRECISION NOT NULL DEFAULT 24,
    "volumeExtLitres" DOUBLE PRECISION NOT NULL DEFAULT 12,
    "stockOpening" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "SbsProduct_code_key" ON "SbsProduct"("code")`,
  `CREATE INDEX IF NOT EXISTS "SbsProduct_family_idx" ON "SbsProduct"("family")`,
  `CREATE INDEX IF NOT EXISTS "SbsProduct_isPublished_idx" ON "SbsProduct"("isPublished")`,
  `CREATE INDEX IF NOT EXISTS "SbsProduct_sortOrder_idx" ON "SbsProduct"("sortOrder")`,

  `CREATE TABLE IF NOT EXISTS "SbsMonthlyLedger" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "dailyEntries" JSONB NOT NULL,
    "salesByCode" JSONB NOT NULL,
    "electricityOverrideFCFA" DOUBLE PRECISION,
    "rawMaterialStock" JSONB NOT NULL,
    "productStock" JSONB NOT NULL,
    "rentalBookings" JSONB NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "SbsMonthlyLedger_year_month_key" ON "SbsMonthlyLedger"("year", "month")`,
  `CREATE INDEX IF NOT EXISTS "SbsMonthlyLedger_year_month_idx" ON "SbsMonthlyLedger"("year", "month")`,

  `CREATE TABLE IF NOT EXISTS "SbsAuditLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "action" TEXT NOT NULL,
    "actor" TEXT NOT NULL,
    "details" JSONB,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "SbsAuditLog_createdAt_idx" ON "SbsAuditLog"("createdAt")`,
  `CREATE INDEX IF NOT EXISTS "SbsAuditLog_actor_idx" ON "SbsAuditLog"("actor")`,
];

export async function ensureNeonTablesExist(): Promise<void> {
  if (schemaDone) return;
  if (!schemaInFlight) {
    schemaInFlight = (async () => {
      const check = await prisma.$queryRawUnsafe<Array<{ cnt: number }>>(
        `SELECT COUNT(*)::int AS cnt FROM information_schema.tables
         WHERE table_schema = 'public'
         AND table_name IN ('Product','EntityManagerAccount','P2mClient','P2mAuditLog','LogistikEquipment','LogistikAuditLog','SbsProduct','SbsFactoryConfig','SbsMonthlyLedger','SbsAuditLog')`
      );
      if ((check?.[0]?.cnt ?? 0) >= 10) {
        schemaDone = true;
        return;
      }

      const tableStmts = DDL_STATEMENTS.filter((s) =>
        s.trimStart().toUpperCase().startsWith('CREATE TABLE')
      );
      const indexStmts = DDL_STATEMENTS.filter(
        (s) => !s.trimStart().toUpperCase().startsWith('CREATE TABLE')
      );

      await Promise.all(tableStmts.map((stmt) => prisma.$executeRawUnsafe(stmt)));
      await Promise.all(indexStmts.map((stmt) => prisma.$executeRawUnsafe(stmt)));
      schemaDone = true;
    })().finally(() => {
      schemaInFlight = null;
    });
  }
  return schemaInFlight;
}
