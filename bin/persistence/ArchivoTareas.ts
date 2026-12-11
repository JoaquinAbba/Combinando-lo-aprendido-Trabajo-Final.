import * as fs from 'fs';
import * as path from 'path';
import { DatosTareaDTO, Tarea } from '../models/Tarea';


export class ArchivoTareas {
  private readonly rutaArchivo: string;

  constructor(nombreArchivo: string = 'tareas.json') {
    this.rutaArchivo = path.resolve(process.cwd(), nombreArchivo);
  }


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

  public guardar(tareas: readonly Tarea[]): void {
    const datosSerializados = tareas.map((t) => t.toJSON());
    fs.writeFileSync(this.rutaArchivo, JSON.stringify(datosSerializados, null, 2), 'utf-8');
  }
}