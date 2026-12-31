/*
  Warnings:

  - A unique constraint covering the columns `[codigoQr]` on the table `Local` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Local" ADD COLUMN     "accesoQrActivo" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "codigoQr" TEXT,
ADD COLUMN     "facebookUrl" TEXT,
ADD COLUMN     "googleMapsUrl" TEXT,
ADD COLUMN     "instagramUrl" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Local_codigoQr_key" ON "Local"("codigoQr");
