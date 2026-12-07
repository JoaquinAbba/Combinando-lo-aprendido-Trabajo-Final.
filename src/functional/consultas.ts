import { DificultadTarea, EstadoTarea, Tarea } from '../models/Tarea';

// ==========================================
// 1. FILTROS PUROS (Funciones de Orden Superior)
// ==========================================

/** Devuelve solo las tareas que no fueron eliminadas lógicamente. */
export const obtenerActivas = (tareas: readonly Tarea[]): Tarea[] =>
  tareas.filter((t) => !t.eliminada);

/** Filtra tareas por estado. */
export const filtrarPorEstado = (estado: EstadoTarea) => (tareas: readonly Tarea[]): Tarea[] =>
  tareas.filter((t) => t.estado === estado);

/** Busca tareas cuyo título contenga la clave (insensible a mayúsculas). */
export const buscarPorTitulo = (clave: string) => (tareas: readonly Tarea[]): Tarea[] =>
  tareas.filter((t) => t.titulo.toLowerCase().includes(clave.toLowerCase().trim()));

// ==========================================
// 2. ESTADÍSTICAS (Punto ⭐ usando reduce)
// ==========================================

export interface EstadisticasTareas {
  total: number;
  porEstado: Record<EstadoTarea, { cantidad: number; porcentaje: number }>;
  porDificultad: Record<DificultadTarea, { cantidad: number; porcentaje: number }>;
}

/**
 * Función pura que calcula estadísticas completas usando reduce (sin bucles for).
 */
export const calcularEstadisticas = (tareas: readonly Tarea[]): EstadisticasTareas => {
  const activas = obtenerActivas(tareas);
  const total = activas.length;

  const calcularPorcentaje = (cant: number): number =>
    total === 0 ? 0 : Number(((cant / total) * 100).toFixed(1));

  const conteoEstados = activas.reduce(
    (acc, t) => ({ ...acc, [t.estado]: acc[t.estado] + 1 }),
    { Pendiente: 0, 'En Curso': 0, Terminada: 0, Cancelada: 0 } as Record<EstadoTarea, number>
  );

  const conteoDificultad = activas.reduce(
    (acc, t) => ({ ...acc, [t.dificultad]: acc[t.dificultad] + 1 }),
    { Facil: 0, Medio: 0, Dificil: 0 } as Record<DificultadTarea, number>
  );

  return {
    total,
    porEstado: {
      Pendiente: { cantidad: conteoEstados.Pendiente, porcentaje: calcularPorcentaje(conteoEstados.Pendiente) },
      'En Curso': { cantidad: conteoEstados['En Curso'], porcentaje: calcularPorcentaje(conteoEstados['En Curso']) },
      Terminada: { cantidad: conteoEstados.Terminada, porcentaje: calcularPorcentaje(conteoEstados.Terminada) },
      Cancelada: { cantidad: conteoEstados.Cancelada, porcentaje: calcularPorcentaje(conteoEstados.Cancelada) },
    },
    porDificultad: {
      Facil: { cantidad: conteoDificultad.Facil, porcentaje: calcularPorcentaje(conteoDificultad.Facil) },
      Medio: { cantidad: conteoDificultad.Medio, porcentaje: calcularPorcentaje(conteoDificultad.Medio) },
      Dificil: { cantidad: conteoDificultad.Dificil, porcentaje: calcularPorcentaje(conteoDificultad.Dificil) },
    },
  };
};

// ==========================================
// 3. INFERENCIAS / CONSULTAS DECLARATIVAS (Punto ⭐)
// ==========================================

/**
 * Inferencia 1: Tareas de prioridad alta (Regla: Dificultad Difícil y no terminada/cancelada).
 */
export const inferirPrioridadAlta = (tareas: readonly Tarea[]): Tarea[] =>
  obtenerActivas(tareas).filter(
    (t) => t.dificultad === 'Dificil' && t.estado !== 'Terminada' && t.estado !== 'Cancelada'
  );

/**
 * Inferencia 2: Tareas vencidas (Regla: Tiene vencimiento anterior a la fecha referencia y no está terminada).
 */
export const inferirVencidas = (fechaReferencia: Date) => (tareas: readonly Tarea[]): Tarea[] =>
  obtenerActivas(tareas).filter(
    (t) =>
      t.vencimiento !== null &&
      t.vencimiento.getTime() < fechaReferencia.getTime() &&
      t.estado !== 'Terminada'
  );

/**
 * Inferencia 3: Tareas relacionadas a una tarea dada.
 * Regla: Misma dificultad o comparten alguna palabra clave significativa (>3 letras) en el título.
 */
export const inferirRelacionadas = (tareaBase: Tarea) => (tareas: readonly Tarea[]): Tarea[] => {
  const palabrasBase = tareaBase.titulo
    .toLowerCase()
    .split(/\s+/)
    .filter((p) => p.length > 3);

  return obtenerActivas(tareas).filter((otra) => {
    if (otra.id === tareaBase.id) return false;
    const mismaDificultad = otra.dificultad === tareaBase.dificultad;
    const compartePalabra = palabrasBase.some((palabra) =>
      otra.titulo.toLowerCase().includes(palabra)
    );
    return mismaDificultad || compartePalabra;
  });
};