import type { EstadoSuscripcion } from "@prisma/client";

export const DIAS_PERIODO_GRACIA = 5;
const MS_POR_DIA = 1000 * 60 * 60 * 24;

export interface ResumenSuscripcion {
  estadoEfectivo: EstadoSuscripcion;
  diasRestantes: number;
  diasGraciaRestantes: number;
  diasVencida: number;
  etiquetaTiempo: string;
}

/**
 * Suma meses preservando el día del mes sin desbordar
 * (ej. 31 de enero + 1 mes = 28/29 de febrero, no 3 de marzo).
 */
export function sumarMeses(fechaBase: Date, meses: number): Date {
  const resultado = new Date(fechaBase);
  const diaOriginal = resultado.getDate();
  resultado.setMonth(resultado.getMonth() + meses);
  if (resultado.getDate() < diaOriginal) {
    resultado.setDate(0);
  }
  return resultado;
}

/**
 * Calcula la nueva fecha de vencimiento al renovar:
 * - Si la suscripción sigue vigente, extiende desde fechaVencimiento actual.
 * - Si ya venció, empieza a contar desde hoy para darle los días completos.
 */
export function calcularNuevaFechaVencimiento(
  fechaVencimientoActual: Date,
  meses: number
): Date {
  const ahora = new Date();
  const base = fechaVencimientoActual > ahora ? fechaVencimientoActual : ahora;
  return sumarMeses(base, meses);
}

/**
 * Evalúa en tiempo real si un local está ACTIVA, en PERIODO_GRACIA o SUSPENDIDA
 * según su fechaVencimiento y su estado almacenado.
 */
export function evaluarSuscripcion(
  fechaVencimiento: Date,
  estadoGuardado: EstadoSuscripcion
): ResumenSuscripcion {
  const ahora = Date.now();
  const diffMs = fechaVencimiento.getTime() - ahora;

  if (estadoGuardado === "SUSPENDIDA") {
    const diasVencida = Math.max(0, Math.floor(-diffMs / MS_POR_DIA));
    return {
      estadoEfectivo: "SUSPENDIDA",
      diasRestantes: 0,
      diasGraciaRestantes: 0,
      diasVencida,
      etiquetaTiempo:
        diasVencida > 0 ? `Vencida hace ${diasVencida} días` : "Suspendida",
    };
  }

  if (diffMs >= 0) {
    const diasRestantes = Math.max(1, Math.ceil(diffMs / MS_POR_DIA));
    return {
      estadoEfectivo: "ACTIVA",
      diasRestantes,
      diasGraciaRestantes: 0,
      diasVencida: 0,
      etiquetaTiempo:
        diasRestantes === 1
          ? "1 día restante"
          : `${diasRestantes} días restantes`,
    };
  }

  const diasVencida = Math.ceil(-diffMs / MS_POR_DIA);
  if (diasVencida <= DIAS_PERIODO_GRACIA) {
    const diasGraciaRestantes = Math.max(1, DIAS_PERIODO_GRACIA - diasVencida + 1);
    return {
      estadoEfectivo: "PERIODO_GRACIA",
      diasRestantes: 0,
      diasGraciaRestantes,
      diasVencida,
      etiquetaTiempo:
        diasGraciaRestantes === 1
          ? "1 día de gracia restante"
          : `${diasGraciaRestantes} días de gracia restantes`,
    };
  }

  return {
    estadoEfectivo: "SUSPENDIDA",
    diasRestantes: 0,
    diasGraciaRestantes: 0,
    diasVencida,
    etiquetaTiempo: `Vencida hace ${diasVencida} días`,
  };
}