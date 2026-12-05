/*
  Warnings:

  - You are about to drop the column `discount` on the `Pricing` table. All the data in the column will be lost.
  - You are about to drop the column `effectiveDate` on the `Pricing` table. All the data in the column will be lost.
  - You are about to drop the column `price` on the `Pricing` table. All the data in the column will be lost.
  - Added the required column `mrp` to the `Pricing` table without a default value. This is not possible if the table is not empty.
  - Added the required column `sellingPrice` to the `Pricing` table without a default value. This is not possible if the table is not empty.
  - Made the column `storeId` on table `Pricing` required. This step will fail if there are existing NULL values in that column.

*/
-- CreateEnum
CREATE TYPE "PricingStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'DELETED');

-- DropForeignKey
ALTER TABLE "Pricing" DROP CONSTRAINT "Pricing_storeId_fkey";

-- AlterTable
ALTER TABLE "Pricing" DROP COLUMN "discount",
DROP COLUMN "effectiveDate",
DROP COLUMN "price",
ADD COLUMN     "effectiveFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "mrp" DOUBLE PRECISION NOT NULL,
ADD COLUMN     "sellingPrice" DOUBLE PRECISION NOT NULL,
ADD COLUMN     "status" "PricingStatus" NOT NULL DEFAULT 'ACTIVE',
ALTER COLUMN "storeId" SET NOT NULL;

-- AddForeignKey
ALTER TABLE "Pricing" ADD CONSTRAINT "Pricing_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- CreateIndex
CREATE UNIQUE INDEX "Pricing_storeId_productId_key" ON "Pricing"("storeId", "productId");
