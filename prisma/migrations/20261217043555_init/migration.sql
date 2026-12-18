-- CreateEnum
CREATE TYPE "RolUsuario" AS ENUM ('SUPOERADMIN', 'ADMINISTRADOR', 'GERENTE');

-- CreateEnum
CREATE TYPE "EstadoSuscripcion" AS ENUM ('ACTIVA', 'PERIODO_GRACIA', 'SUSPENDIDA');

-- CreateEnum
CREATE TYPE "TemaMenu" AS ENUM ('BLANCO', 'OSCURO');

-- CreateEnum
CREATE TYPE "TipoImagenCategoria" AS ENUM ('COMIDA', 'ENTRADAS', 'BEBIDAS', 'POSTRES');

-- CreateEnum
CREATE TYPE "EstadoSticker" AS ENUM ('DISPONIBLE_STOCK', 'ASIGNADO', 'DESACTIVADO');

-- CreateEnum
CREATE TYPE "TipoAsignacionSticker" AS ENUM ('CONTRATADO', 'REPUESTO_GRATIS', 'REPUESTO_EXTRA');

-- CreateTable
CREATE TABLE "Local" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "temaMenu" "TemaMenu" NOT NULL DEFAULT 'OSCURO',
    "estadoSuscripcion" "EstadoSuscripcion" NOT NULL DEFAULT 'ACTIVA',
    "fechaVencimiento" TIMESTAMP(3) NOT NULL,
    "stickersContratados" INTEGER NOT NULL DEFAULT 10,
    "repuestosGratuitosTotales" INTEGER NOT NULL DEFAULT 3,
    "repuestosGratuitosUsados" INTEGER NOT NULL DEFAULT 0,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Local_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Usuario" (
    "id" TEXT NOT NULL,
    "localId" TEXT,
    "username" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "rol" "RolUsuario" NOT NULL,
    "tokenVersion" INTEGER NOT NULL DEFAULT 1,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StickerNfc" (
    "id" TEXT NOT NULL,
    "codigoSlug" TEXT NOT NULL,
    "localId" TEXT,
    "tipoAsignacion" "TipoAsignacionSticker",
    "estado" "EstadoSticker" NOT NULL DEFAULT 'DISPONIBLE_STOCK',
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StickerNfc_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Categoria" (
    "id" TEXT NOT NULL,
    "localId" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "tipoImagenDefault" "TipoImagenCategoria" NOT NULL,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "activa" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Categoria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Subcategoria" (
    "id" TEXT NOT NULL,
    "localId" TEXT NOT NULL,
    "categoriaId" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "tipoImagenDefault" "TipoImagenCategoria",
    "orden" INTEGER NOT NULL DEFAULT 0,
    "activa" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Subcategoria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Producto" (
    "id" TEXT NOT NULL,
    "localId" TEXT NOT NULL,
    "categoriaId" TEXT NOT NULL,
    "subcategoriaId" TEXT,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT,
    "precio" DECIMAL(10,2) NOT NULL,
    "imagenUrl" TEXT,
    "disponible" BOOLEAN NOT NULL DEFAULT true,
    "orden" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Producto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Promocion" (
    "id" TEXT NOT NULL,
    "localId" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "descripcion" TEXT,
    "etiquetaPrecio" TEXT,
    "imagenUrl" TEXT,
    "diasSemana" TEXT[],
    "activa" BOOLEAN NOT NULL DEFAULT true,
    "orden" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Promocion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Local_slug_key" ON "Local"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_username_key" ON "Usuario"("username");

-- CreateIndex
CREATE INDEX "Usuario_localId_idx" ON "Usuario"("localId");

-- CreateIndex
CREATE UNIQUE INDEX "StickerNfc_codigoSlug_key" ON "StickerNfc"("codigoSlug");

-- CreateIndex
CREATE INDEX "StickerNfc_localId_idx" ON "StickerNfc"("localId");

-- CreateIndex
CREATE INDEX "Categoria_localId_idx" ON "Categoria"("localId");

-- CreateIndex
CREATE INDEX "Subcategoria_localId_idx" ON "Subcategoria"("localId");

-- CreateIndex
CREATE INDEX "Subcategoria_categoriaId_idx" ON "Subcategoria"("categoriaId");

-- CreateIndex
CREATE INDEX "Producto_localId_idx" ON "Producto"("localId");

-- CreateIndex
CREATE INDEX "Producto_categoriaId_idx" ON "Producto"("categoriaId");

-- CreateIndex
CREATE INDEX "Producto_subcategoriaId_idx" ON "Producto"("subcategoriaId");

-- CreateIndex
CREATE INDEX "Promocion_localId_idx" ON "Promocion"("localId");

-- AddForeignKey
ALTER TABLE "Usuario" ADD CONSTRAINT "Usuario_localId_fkey" FOREIGN KEY ("localId") REFERENCES "Local"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StickerNfc" ADD CONSTRAINT "StickerNfc_localId_fkey" FOREIGN KEY ("localId") REFERENCES "Local"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Categoria" ADD CONSTRAINT "Categoria_localId_fkey" FOREIGN KEY ("localId") REFERENCES "Local"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subcategoria" ADD CONSTRAINT "Subcategoria_localId_fkey" FOREIGN KEY ("localId") REFERENCES "Local"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subcategoria" ADD CONSTRAINT "Subcategoria_categoriaId_fkey" FOREIGN KEY ("categoriaId") REFERENCES "Categoria"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Producto" ADD CONSTRAINT "Producto_localId_fkey" FOREIGN KEY ("localId") REFERENCES "Local"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Producto" ADD CONSTRAINT "Producto_categoriaId_fkey" FOREIGN KEY ("categoriaId") REFERENCES "Categoria"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Producto" ADD CONSTRAINT "Producto_subcategoriaId_fkey" FOREIGN KEY ("subcategoriaId") REFERENCES "Subcategoria"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Promocion" ADD CONSTRAINT "Promocion_localId_fkey" FOREIGN KEY ("localId") REFERENCES "Local"("id") ON DELETE CASCADE ON UPDATE CASCADE;
