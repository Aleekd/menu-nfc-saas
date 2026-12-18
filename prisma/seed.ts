import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Iniciando carga de datos iniciales (seed)...");

  // 1. Crear Superadministrador (localId = null porque administra todo el SaaS)
  const superadminHash = await bcrypt.hash("Admin1234!", 10);

  await prisma.usuario.upsert({
    where: { username: "superadmin" },
    update: {},
    create: {
      username: "superadmin",
      passwordHash: superadminHash,
      rol: "SUPERADMIN",
      localId: null,
    },
  });

  // 2. Crear un Bar de prueba ("La Cantina Demo") con 30 días de suscripción
  const fechaVencimiento = new Date();
  fechaVencimiento.setDate(fechaVencimiento.getDate() + 30);

  const localDemo = await prisma.local.upsert({
    where: { slug: "la-cantina" },
    update: {},
    create: {
      slug: "la-cantina",
      nombre: "La Cantina Demo",
      temaMenu: "OSCURO",
      estadoSuscripcion: "ACTIVA",
      fechaVencimiento,
      stickersContratados: 10,
      repuestosGratuitosTotales: 3,
      repuestosGratuitosUsados: 0,
    },
  });

  // 3. Crear usuarios del bar (<slug>-adm y <slug>-ger)
  const barPassHash = await bcrypt.hash("Bar1234!", 10);

  await prisma.usuario.upsert({
    where: { username: "la-cantina-adm" },
    update: {},
    create: {
      username: "la-cantina-adm",
      passwordHash: barPassHash,
      rol: "ADMINISTRADOR",
      localId: localDemo.id,
    },
  });

  await prisma.usuario.upsert({
    where: { username: "la-cantina-ger" },
    update: {},
    create: {
      username: "la-cantina-ger",
      passwordHash: barPassHash,
      rol: "GERENTE",
      localId: localDemo.id,
    },
  });

  // 4. Crear Stickers NFC (2 asignados al bar + 1 disponible en stock)
  await prisma.stickerNfc.upsert({
    where: { codigoSlug: "mesa-01-cantina" },
    update: {},
    create: {
      codigoSlug: "mesa-01-cantina",
      localId: localDemo.id,
      tipoAsignacion: "CONTRATADO",
      estado: "ASIGNADO",
    },
  });

  await prisma.stickerNfc.upsert({
    where: { codigoSlug: "stock-001" },
    update: {},
    create: {
      codigoSlug: "stock-001",
      localId: null,
      estado: "DISPONIBLE_STOCK",
    },
  });

  // 5. Cargar Categorías, Subcategorías, Productos y Promoción solo si el bar aún no tiene menú
  const categoriasExistentes = await prisma.categoria.count({
    where: { localId: localDemo.id },
  });

  if (categoriasExistentes === 0) {
    // Categoría Comida + subcategorías (Entradas sobrescribe imagen default a ENTRADAS)
    const catComida = await prisma.categoria.create({
      data: {
        localId: localDemo.id,
        nombre: "Comida",
        tipoImagenDefault: "COMIDA",
        orden: 1,
      },
    });

    const subEntradas = await prisma.subcategoria.create({
      data: {
        localId: localDemo.id,
        categoriaId: catComida.id,
        nombre: "Entradas",
        tipoImagenDefault: "ENTRADAS",
        orden: 1,
      },
    });

    const subFuertes = await prisma.subcategoria.create({
      data: {
        localId: localDemo.id,
        categoriaId: catComida.id,
        nombre: "Platos Fuertes",
        tipoImagenDefault: null, // Hereda COMIDA de la categoría padre
        orden: 2,
      },
    });

    // Categoría Bebidas + subcategorías (Whisky y Litros)
    const catBebidas = await prisma.categoria.create({
      data: {
        localId: localDemo.id,
        nombre: "Bebidas",
        tipoImagenDefault: "BEBIDAS",
        orden: 2,
      },
    });

    const subWhisky = await prisma.subcategoria.create({
      data: {
        localId: localDemo.id,
        categoriaId: catBebidas.id,
        nombre: "Whisky",
        orden: 1,
      },
    });

    const subLitros = await prisma.subcategoria.create({
      data: {
        localId: localDemo.id,
        categoriaId: catBebidas.id,
        nombre: "Litros",
        orden: 2,
      },
    });

    // Categoría Postres SIN subcategoría (demuestra que subcategoriaId es opcional)
    const catPostres = await prisma.categoria.create({
      data: {
        localId: localDemo.id,
        nombre: "Postres",
        tipoImagenDefault: "POSTRES",
        orden: 3,
      },
    });

    // Productos variados (incluyendo uno agotado para probar el switch)
    await prisma.producto.createMany({
      data: [
        {
          localId: localDemo.id,
          categoriaId: catComida.id,
          subcategoriaId: subEntradas.id,
          nombre: "Guacamole con Chicharrón",
          descripcion: "Preparado al momento con totopos artesanales.",
          precio: 145.0,
          disponible: true,
          orden: 1,
        },
        {
          localId: localDemo.id,
          categoriaId: catComida.id,
          subcategoriaId: subFuertes.id,
          nombre: "Hamburguesa Doble BBQ",
          descripcion: "300g de carne Angus, queso cheddar y aros de cebolla.",
          precio: 220.0,
          disponible: false, // Agotado para probar el filtro/etiqueta
          orden: 1,
        },
        {
          localId: localDemo.id,
          categoriaId: catBebidas.id,
          subcategoriaId: subWhisky.id,
          nombre: "Buchanan's 12 (Copa)",
          descripcion: "Copa de 1.5 oz con mezclador a elegir.",
          precio: 190.0,
          disponible: true,
          orden: 1,
        },
        {
          localId: localDemo.id,
          categoriaId: catBebidas.id,
          subcategoriaId: subLitros.id,
          nombre: "Azulito de Litro",
          descripcion: "Vodka, curazao azul, bebida energética y gomitas.",
          precio: 165.0,
          disponible: true,
          orden: 1,
        },
        {
          localId: localDemo.id,
          categoriaId: catPostres.id,
          subcategoriaId: null, // Directo bajo Postres
          nombre: "Pastel de Chocolate",
          descripcion: "Rebanada tibia con helado de vainilla.",
          precio: 110.0,
          disponible: true,
          orden: 1,
        },
      ],
    });

    // Promoción del día
    await prisma.promocion.create({
      data: {
        localId: localDemo.id,
        titulo: "2x1 en Litros",
        descripcion: "Aplica en Azulitos y Mojitos todos los jueves y viernes.",
        etiquetaPrecio: "$165",
        diasSemana: ["JUEVES", "VIERNES"],
        activa: true,
        orden: 1,
      },
    });
  }

  console.log("Seed completado con éxito.");
}

main()
  .catch((e) => {
    console.error("Error en seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
