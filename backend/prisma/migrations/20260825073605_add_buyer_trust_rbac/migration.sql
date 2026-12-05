-- CreateEnum
CREATE TYPE "BuyerTrustStatus" AS ENUM ('GOOD_STANDING', 'WATCH_LIST', 'FLAGGED', 'BLACKLISTED');

-- CreateTable
CREATE TABLE "BuyerTrustProfile" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "trustStatus" "BuyerTrustStatus" NOT NULL DEFAULT 'GOOD_STANDING',
    "totalOutstandingAll" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "totalPaidAll" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "vendorsWithDebt" INTEGER NOT NULL DEFAULT 0,
    "lastStatusChange" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "statusChangedBy" TEXT,
    "statusChangeReason" TEXT,
    "gracePeriodDays" INTEGER NOT NULL DEFAULT 30,
    "autoFlagEnabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BuyerTrustProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BuyerTrustHistory" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "previousStatus" "BuyerTrustStatus" NOT NULL,
    "newStatus" "BuyerTrustStatus" NOT NULL,
    "changedBy" TEXT,
    "reason" TEXT,
    "isAutomatic" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BuyerTrustHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BuyerTrustProfile_customerId_key" ON "BuyerTrustProfile"("customerId");

-- CreateIndex
CREATE INDEX "BuyerTrustProfile_trustStatus_idx" ON "BuyerTrustProfile"("trustStatus");

-- CreateIndex
CREATE INDEX "BuyerTrustHistory_profileId_idx" ON "BuyerTrustHistory"("profileId");

-- AddForeignKey
ALTER TABLE "BuyerTrustProfile" ADD CONSTRAINT "BuyerTrustProfile_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuyerTrustHistory" ADD CONSTRAINT "BuyerTrustHistory_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "BuyerTrustProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
