-- Migration: 20261204_checkout_pincode_order_tracking
-- Adds AddressType, expanded OrderStatus tracking workflow, OrderStatusHistory,
-- enhanced ServiceablePincode fields (area, country, isServiceable, deliveryCharge, estimatedDeliveryDays),
-- and ServiceablePincodeAudit for admin PIN code change tracking.

DO $$ BEGIN
  CREATE TYPE "AddressType" AS ENUM ('HOME', 'WORK', 'OTHER');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TYPE "OrderStatus" ADD VALUE IF NOT EXISTS 'ORDER_PLACED';
ALTER TYPE "OrderStatus" ADD VALUE IF NOT EXISTS 'PACKED';
ALTER TYPE "OrderStatus" ADD VALUE IF NOT EXISTS 'SHIPPED';
ALTER TYPE "OrderStatus" ADD VALUE IF NOT EXISTS 'OUT_FOR_DELIVERY';
ALTER TYPE "OrderStatus" ADD VALUE IF NOT EXISTS 'RETURN_REQUESTED';
ALTER TYPE "OrderStatus" ADD VALUE IF NOT EXISTS 'RETURNED';
ALTER TYPE "OrderStatus" ADD VALUE IF NOT EXISTS 'REFUNDED';

ALTER TABLE "Address"
  ADD COLUMN IF NOT EXISTS "addressType" "AddressType" NOT NULL DEFAULT 'HOME';

ALTER TABLE "Order"
  ADD COLUMN IF NOT EXISTS "hasCustomItems" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "ServiceablePincode"
  ADD COLUMN IF NOT EXISTS "area" TEXT,
  ADD COLUMN IF NOT EXISTS "country" TEXT NOT NULL DEFAULT 'India',
  ADD COLUMN IF NOT EXISTS "isServiceable" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "deliveryCharge" INTEGER,
  ADD COLUMN IF NOT EXISTS "estimatedDeliveryDays" TEXT;

CREATE INDEX IF NOT EXISTS "ServiceablePincode_isServiceable_idx" ON "ServiceablePincode"("isServiceable");

CREATE TABLE IF NOT EXISTS "OrderStatusHistory" (
  "id" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "previousStatus" "OrderStatus",
  "newStatus" "OrderStatus" NOT NULL,
  "remarks" TEXT,
  "updatedBy" TEXT,
  "updatedByRole" TEXT NOT NULL DEFAULT 'SYSTEM',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "OrderStatusHistory_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "OrderStatusHistory_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "OrderStatusHistory_orderId_createdAt_idx" ON "OrderStatusHistory"("orderId", "createdAt");

CREATE TABLE IF NOT EXISTS "ServiceablePincodeAudit" (
  "id" TEXT NOT NULL,
  "pincodeId" TEXT,
  "pincode" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "previousValue" JSONB,
  "newValue" JSONB,
  "performedById" TEXT,
  "performedByName" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ServiceablePincodeAudit_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "ServiceablePincodeAudit_pincode_idx" ON "ServiceablePincodeAudit"("pincode");
CREATE INDEX IF NOT EXISTS "ServiceablePincodeAudit_createdAt_idx" ON "ServiceablePincodeAudit"("createdAt");
