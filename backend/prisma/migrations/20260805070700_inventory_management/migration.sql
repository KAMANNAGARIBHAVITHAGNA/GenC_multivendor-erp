-- CreateEnum
CREATE TYPE "InventoryStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'DELETED');

-- DropIndex
DROP INDEX "Inventory_productId_storeId_key";

-- AlterTable
ALTER TABLE "Inventory" DROP COLUMN "minStockLevel",
ADD COLUMN     "minimumStock" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "status" "InventoryStatus" NOT NULL DEFAULT 'ACTIVE';

-- CreateIndex
CREATE UNIQUE INDEX "Inventory_storeId_productId_key" ON "Inventory"("storeId", "productId");

