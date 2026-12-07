import * as fs from 'fs';
import * as path from 'path';
import { DatosTareaDTO, Tarea } from '../models/Tarea';

/**
 * Clase encargada exclusivamente de persistir y recuperar tareas en formato JSON.
 */
export class ArchivoTareas {
  private readonly rutaArchivo: string;

  constructor(nombreArchivo: string = 'tareas.json') {
    this.rutaArchivo = path.resolve(process.cwd(), nombreArchivo);
  }

  /**
   * Lee el archivo JSON y reconstruye las instancias de Tarea.
   */
  public cargar(): Tarea[] {
    try {
      if (!fs.existsSync(this.rutaArchivo)) {
        return [];
      }
      const contenido = fs.readFileSync(this.rutaArchivo, 'utf-8');
      const datosCrudos: DatosTareaDTO[] = JSON.parse(contenido);
      return datosCrudos.map((dto) => new Tarea(dto));
    } catch (error) {
      console.error('Error al leer el archivo de tareas, iniciando lista vacía.');
      return [];
    }
  }

  /**
   * Guarda el listado completo de tareas en el disco.
   */
  public guardar(tareas: readonly Tarea[]): void {
    const datosSerializados = tareas.map((t) => t.toJSON());
    fs.writeFileSync(this.rutaArchivo, JSON.stringify(datosSerializados, null, 2), 'utf-8');
  }
}