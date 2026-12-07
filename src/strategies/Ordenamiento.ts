import { DificultadTarea, Tarea } from '../models/Tarea';

/**
 * Interfaz que define el contrato polimórfico para ordenar tareas.
 */
export interface CriterioOrdenamiento {
  ordenar(tareas: readonly Tarea[]): Tarea[];
}

export class OrdenPorTitulo implements CriterioOrdenamiento {
  public ordenar(tareas: readonly Tarea[]): Tarea[] {
    // [...tareas] crea una copia para respetar la inmutabilidad funcional
    return [...tareas].sort((a, b) => a.titulo.localeCompare(b.titulo));
  }
}

export class OrdenPorCreacion implements CriterioOrdenamiento {
  public ordenar(tareas: readonly Tarea[]): Tarea[] {
    return [...tareas].sort((a, b) => a.creacion.getTime() - b.creacion.getTime());
  }
}

export class OrdenPorVencimiento implements CriterioOrdenamiento {
  public ordenar(tareas: readonly Tarea[]): Tarea[] {
    return [...tareas].sort((a, b) => {
      if (!a.vencimiento) return 1; // Las que no tienen vencimiento van al final
      if (!b.vencimiento) return -1;
      return a.vencimiento.getTime() - b.vencimiento.getTime();
    });
  }
}

export class OrdenPorDificultad implements CriterioOrdenamiento {
  private readonly peso: Record<DificultadTarea, number> = {
    Facil: 1,
    Medio: 2,
    Dificil: 3,
  };

  public ordenar(tareas: readonly Tarea[]): Tarea[] {
    return [...tareas].sort((a, b) => this.peso[b.dificultad] - this.peso[a.dificultad]);
  }
}