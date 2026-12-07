import { randomUUID } from 'crypto';

// Tipos acotados para evitar errores (Programación Estructurada / Tipado)
export type EstadoTarea = 'Pendiente' | 'En Curso' | 'Terminada' | 'Cancelada';
export type DificultadTarea = 'Facil' | 'Medio' | 'Dificil';

export interface DatosTareaDTO {
  id?: string;
  titulo: string;
  descripcion?: string;
  estado?: EstadoTarea;
  creacion?: string;
  ultimaEdicion?: string;
  vencimiento?: string | null;
  dificultad?: DificultadTarea;
  eliminada?: boolean;
}

/**
 * Clase que representa una Tarea dentro del sistema.
 * Aplica encapsulamiento y responsabilidad única sobre sus propios datos.
 */
export class Tarea {
  private readonly _id: string;
  private _titulo: string;
  private _descripcion: string;
  private _estado: EstadoTarea;
  private readonly _creacion: Date;
  private _ultimaEdicion: Date;
  private _vencimiento: Date | null;
  private _dificultad: DificultadTarea;
  private _eliminada: boolean;

  constructor(datos: DatosTareaDTO) {
    // Validación de entrada (Estructurada)
    if (!datos.titulo || datos.titulo.trim().length === 0 || datos.titulo.length > 100) {
      throw new Error('El título es obligatorio y debe tener hasta 100 caracteres.');
    }

    this._id = datos.id ?? randomUUID().slice(0, 8); // ID corto de 8 caracteres para leer fácil en consola
    this._titulo = datos.titulo.trim();
    this._descripcion = (datos.descripcion ?? '').slice(0, 500);
    this._estado = datos.estado ?? 'Pendiente';
    this._creacion = datos.creacion ? new Date(datos.creacion) : new Date();
    this._ultimaEdicion = datos.ultimaEdicion ? new Date(datos.ultimaEdicion) : new Date(this._creacion);
    this._vencimiento = datos.vencimiento ? new Date(datos.vencimiento) : null;
    this._dificultad = datos.dificultad ?? 'Facil';
    this._eliminada = datos.eliminada ?? false;
  }

  // Getters (Ocultamiento de detalles internos)
  get id(): string { return this._id; }
  get titulo(): string { return this._titulo; }
  get descripcion(): string { return this._descripcion; }
  get estado(): EstadoTarea { return this._estado; }
  get creacion(): Date { return this._creacion; }
  get ultimaEdicion(): Date { return this._ultimaEdicion; }
  get vencimiento(): Date | null { return this._vencimiento; }
  get dificultad(): DificultadTarea { return this._dificultad; }
  get eliminada(): boolean { return this._eliminada; }

  /**
   * Aplica Eliminación Lógica (Soft Delete) marcando la tarea sin borrarla del archivo.
   */
  public eliminarLogicamente(): void {
    this._eliminada = true;
    this.actualizarFechaEdicion();
  }

  /**
   * Actualiza los atributos permitidos de la tarea y registra la fecha de edición.
   */
  public editar(cambios: {
    titulo?: string;
    descripcion?: string;
    estado?: EstadoTarea;
    dificultad?: DificultadTarea;
    vencimiento?: Date | null;
  }): void {
    if (cambios.titulo !== undefined && cambios.titulo.trim() !== '') {
      this._titulo = cambios.titulo.trim().slice(0, 100);
    }
    if (cambios.descripcion !== undefined) {
      this._descripcion = cambios.descripcion.slice(0, 500);
    }
    if (cambios.estado !== undefined) {
      this._estado = cambios.estado;
    }
    if (cambios.dificultad !== undefined) {
      this._dificultad = cambios.dificultad;
    }
    if (cambios.vencimiento !== undefined) {
      this._vencimiento = cambios.vencimiento;
    }
    this.actualizarFechaEdicion();
  }

  private actualizarFechaEdicion(): void {
    this._ultimaEdicion = new Date();
  }

  /**
   * Representación visual de la dificultad con estrellas (Bonus TP1).
   */
  public obtenerDificultadVisual(): string {
    const mapa: Record<DificultadTarea, string> = {
      Facil: '★☆☆ (Fácil)',
      Medio: '★★☆ (Medio)',
      Dificil: '★★★ (Difícil)',
    };
    return mapa[this._dificultad];
  }

  /**
   * Serializa la instancia a un objeto plano para guardar en JSON.
   */
  public toJSON(): DatosTareaDTO {
    return {
      id: this._id,
      titulo: this._titulo,
      descripcion: this._descripcion,
      estado: this._estado,
      creacion: this._creacion.toISOString(),
      ultimaEdicion: this._ultimaEdicion.toISOString(),
      vencimiento: this._vencimiento ? this._vencimiento.toISOString() : null,
      dificultad: this._dificultad,
      eliminada: this._eliminada,
    };
  }
}