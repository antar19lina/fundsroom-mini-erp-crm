-- CustomerType: CUSTOMER/LEAD -> RETAIL/WHOLESALE/DISTRIBUTOR
CREATE TYPE "CustomerType_new" AS ENUM ('RETAIL', 'WHOLESALE', 'DISTRIBUTOR');

ALTER TABLE "Customer"
  ALTER COLUMN "type" DROP DEFAULT;

ALTER TABLE "Customer"
  ALTER COLUMN "type" TYPE "CustomerType_new"
  USING (
    CASE
      WHEN "type"::text = 'LEAD' THEN 'RETAIL'::"CustomerType_new"
      WHEN "type"::text = 'CUSTOMER' THEN 'WHOLESALE'::"CustomerType_new"
      ELSE 'RETAIL'::"CustomerType_new"
    END
  );

DROP TYPE "CustomerType";
ALTER TYPE "CustomerType_new" RENAME TO "CustomerType";

ALTER TABLE "Customer"
  ALTER COLUMN "type" SET DEFAULT 'RETAIL'::"CustomerType";

-- CustomerStatus default to LEAD (enum values already exist)
ALTER TABLE "Customer"
  ALTER COLUMN "status" SET DEFAULT 'LEAD'::"CustomerStatus";

-- Rename phone -> mobile
ALTER TABLE "Customer" RENAME COLUMN "phone" TO "mobile";

-- businessName required
UPDATE "Customer"
SET "businessName" = COALESCE(NULLIF("businessName", ''), name)
WHERE "businessName" IS NULL OR "businessName" = '';

ALTER TABLE "Customer"
  ALTER COLUMN "businessName" SET NOT NULL;

-- Indexes
CREATE INDEX IF NOT EXISTS "Customer_name_idx" ON "Customer"("name");
CREATE INDEX IF NOT EXISTS "Customer_mobile_idx" ON "Customer"("mobile");
CREATE INDEX IF NOT EXISTS "Customer_businessName_idx" ON "Customer"("businessName");
CREATE INDEX IF NOT EXISTS "Customer_status_idx" ON "Customer"("status");
CREATE INDEX IF NOT EXISTS "Product_name_idx" ON "Product"("name");
CREATE INDEX IF NOT EXISTS "Product_category_idx" ON "Product"("category");
CREATE INDEX IF NOT EXISTS "Challan_status_idx" ON "Challan"("status");

-- Follow-up notes
CREATE TABLE "FollowUpNote" (
  "id" TEXT NOT NULL,
  "customerId" TEXT NOT NULL,
  "note" TEXT NOT NULL,
  "followUpAt" TIMESTAMP(3),
  "createdById" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "FollowUpNote_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "FollowUpNote_customerId_idx" ON "FollowUpNote"("customerId");

ALTER TABLE "FollowUpNote"
  ADD CONSTRAINT "FollowUpNote_customerId_fkey"
  FOREIGN KEY ("customerId") REFERENCES "Customer"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "FollowUpNote"
  ADD CONSTRAINT "FollowUpNote_createdById_fkey"
  FOREIGN KEY ("createdById") REFERENCES "User"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

-- Challan total quantity
ALTER TABLE "Challan" ADD COLUMN IF NOT EXISTS "totalQuantity" INTEGER NOT NULL DEFAULT 0;

UPDATE "Challan" c
SET "totalQuantity" = COALESCE((
  SELECT SUM(i."quantity") FROM "ChallanItem" i WHERE i."challanId" = c."id"
), 0);
