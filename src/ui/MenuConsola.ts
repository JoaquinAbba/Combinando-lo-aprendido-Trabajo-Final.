import * as readline from 'readline';
import {
  buscarPorTitulo,
  calcularEstadisticas,
  filtrarPorEstado,
  inferirPrioridadAlta,
  inferirRelacionadas,
  inferirVencidas,
  obtenerActivas,
} from '../functional/consultas';
import { pipe } from '../functional/composicion';
import { DificultadTarea, EstadoTarea, Tarea } from '../models/Tarea';
import { ArchivoTareas } from '../persistence/ArchivoTareas';
import {
  CriterioOrdenamiento,
  OrdenPorCreacion,
  OrdenPorDificultad,
  OrdenPorTitulo,
  OrdenPorVencimiento,
} from '../strategies/Ordenamiento';

export class MenuConsola {
  private rl: readline.Interface;
  private repositorio: ArchivoTareas;
  private tareas: Tarea[];

  constructor() {
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    this.repositorio = new ArchivoTareas('tareas.json');
    this.tareas = this.repositorio.cargar();
  }

  /** Helper estructurado para leer texto de forma asíncrona sin callbacks anidados. */
  private preguntar(texto: string): Promise<string> {
    return new Promise((resolve) => this.rl.question(texto, resolve));
  }

  public async iniciar(): Promise<void> {
    let salir = false;

    while (!salir) {
      console.log('\n====================================');
      console.log('   GESTOR DE TAREAS - ToDo LIST');
      console.log('====================================');
      console.log('[1] Ver mis tareas');
      console.log('[2] Buscar una tarea');
      console.log('[3] Agregar una tarea');
      console.log('[4] Estadísticas e Inferencias (⭐)');
      console.log('[0] Salir');

      const opcion = (await this.preguntar('\nElige una opción: ')).trim();

      switch (opcion) {
        case '1':
          await this.menuVerTareas();
          break;
        case '2':
          await this.menuBuscarTarea();
          break;
        case '3':
          await this.menuAgregarTarea();
          break;
        case '4':
          await this.menuEstadisticasYConsultas();
          break;
        case '0':
          salir = true;
          console.log('Saliendo del Programa...');
          break;
        default:
          console.log('⚠️ Opción inválida. Ingresá un número del menú.');
      }
    }
    this.rl.close();
  }

  private async menuVerTareas(): Promise<void> {
    console.log('\n--- ¿Qué tareas deseas ver? ---');
    console.log('[1] Todas las activas');
    console.log('[2] Pendientes');
    console.log('[3] En Curso');
    console.log('[4] Terminadas');
    console.log('[0] Volver');

    const op = (await this.preguntar('Opción: ')).trim();
    if (op === '0') return;

    let filtradas: Tarea[] = [];
    if (op === '1') filtradas = obtenerActivas(this.tareas);
    else if (op === '2') filtradas = pipe(obtenerActivas, filtrarPorEstado('Pendiente'))(this.tareas);
    else if (op === '3') filtradas = pipe(obtenerActivas, filtrarPorEstado('En Curso'))(this.tareas);
    else if (op === '4') filtradas = pipe(obtenerActivas, filtrarPorEstado('Terminada'))(this.tareas);
    else {
      console.log('⚠️ Opción inválida.');
      return;
    }

    const ordenadas = await this.elegirOrdenamiento(filtradas);
    await this.mostrarListadoYSeleccionar(ordenadas);
  }

  private async elegirOrdenamiento(lista: Tarea[]): Promise<Tarea[]> {
    if (lista.length <= 1) return lista;

    console.log('\nOrdenar por: [1] Título | [2] Vencimiento | [3] Creación | [4] Dificultad | [Enter] Sin orden');
    const op = (await this.preguntar('Orden: ')).trim();

    const estrategias: Record<string, CriterioOrdenamiento> = {
      '1': new OrdenPorTitulo(),
      '2': new OrdenPorVencimiento(),
      '3': new OrdenPorCreacion(),
      '4': new OrdenPorDificultad(),
    };

    const estrategia = estrategias[op];
    return estrategia ? estrategia.ordenar(lista) : lista;
  }

  private async mostrarListadoYSeleccionar(lista: Tarea[]): Promise<void> {
    if (lista.length === 0) {
      console.log('\n📭 No hay tareas para mostrar.');
      return;
    }

    console.log('\n--- LISTADO DE TAREAS ---');
    lista.forEach((t, index) => {
      console.log(`[${index + 1}] (${t.id}) ${t.titulo} | ${t.estado} | ${t.obtenerDificultadVisual()}`);
    });

    const sel = (await this.preguntar('\nElige el número de tarea para ver detalle (0 para volver): ')).trim();
    const indice = Number(sel) - 1;

    if (sel === '0') return;
    if (Number.isNaN(indice) || indice < 0 || indice >= lista.length) {
      console.log('⚠️ Selección inválida.');
      return;
    }

    await this.menuDetalleTarea(lista[indice]);
  }

  private async menuDetalleTarea(tarea: Tarea): Promise<void> {
    console.log('\n==============================');
    console.log(`ID:            ${tarea.id}`);
    console.log(`Título:        ${tarea.titulo}`);
    console.log(`Descripción:   ${tarea.descripcion || 'Sin datos'}`);
    console.log(`Estado:        ${tarea.estado}`);
    console.log(`Dificultad:    ${tarea.obtenerDificultadVisual()}`);
    console.log(`Creación:      ${tarea.creacion.toLocaleDateString()}`);
    console.log(`Últ. Edición:  ${tarea.ultimaEdicion.toLocaleDateString()}`);
    console.log(`Vencimiento:   ${tarea.vencimiento ? tarea.vencimiento.toLocaleDateString() : 'Sin datos'}`);
    console.log('==============================');
    console.log('[E] Editar | [X] Eliminar (Soft Delete) | [R] Ver relacionadas | [0] Volver');

    const op = (await this.preguntar('Acción: ')).trim().toUpperCase();

    if (op === 'E') {
      await this.menuEditarTarea(tarea);
    } else if (op === 'X') {
      tarea.eliminarLogicamente();
      this.repositorio.guardar(this.tareas);
      console.log('🗑️ Tarea eliminada lógicamente.');
    } else if (op === 'R') {
      const relacionadas = inferirRelacionadas(tarea)(this.tareas);
      console.log(`\n🔗 Tareas relacionadas a "${tarea.titulo}":`);
      await this.mostrarListadoYSeleccionar(relacionadas);
    }
  }

  private async menuEditarTarea(tarea: Tarea): Promise<void> {
    console.log('\n--- EDITAR TAREA (Dejá vacío para mantener el valor actual) ---');
    const titulo = await this.preguntar(`Título [${tarea.titulo}]: `);
    const descripcion = await this.preguntar(`Descripción [${tarea.descripcion}]: `);
    const est = await this.preguntar('Estado ([1] Pendiente, [2] En Curso, [3] Terminada, [4] Cancelada): ');
    const dif = await this.preguntar('Dificultad ([1] Fácil, [2] Medio, [3] Difícil): ');
    const venc = await this.preguntar('Vencimiento YYYY-MM-DD (espacio para borrar): ');

    const mapaEstado: Record<string, EstadoTarea> = {
      '1': 'Pendiente', '2': 'En Curso', '3': 'Terminada', '4': 'Cancelada',
    };
    const mapaDificultad: Record<string, DificultadTarea> = {
      '1': 'Facil', '2': 'Medio', '3': 'Dificil',
    };

    let nuevoVencimiento: Date | null | undefined = undefined;
    if (venc === ' ') nuevoVencimiento = null;
    else if (venc.trim() !== '' && !Number.isNaN(Date.parse(venc))) nuevoVencimiento = new Date(venc);

    tarea.editar({
      titulo: titulo || undefined,
      descripcion: descripcion || undefined,
      estado: mapaEstado[est.trim()],
      dificultad: mapaDificultad[dif.trim()],
      vencimiento: nuevoVencimiento,
    });

    this.repositorio.guardar(this.tareas);
    console.log('✅ Tarea actualizada y guardada.');
  }

  private async menuBuscarTarea(): Promise<void> {
    const clave = await this.preguntar('\nIngresá palabra clave a buscar en el título: ');
    const resultados = pipe(obtenerActivas, buscarPorTitulo(clave))(this.tareas);
    await this.mostrarListadoYSeleccionar(resultados);
  }

  private async menuAgregarTarea(): Promise<void> {
    console.log('\n--- NUEVA TAREA ---');
    const titulo = await this.preguntar('Título (obligatorio): ');
    const descripcion = await this.preguntar('Descripción (opcional): ');
    const dif = await this.preguntar('Dificultad ([1] Fácil [defecto], [2] Medio, [3] Difícil): ');
    const venc = await this.preguntar('Vencimiento YYYY-MM-DD (opcional): ');

    const mapaDificultad: Record<string, DificultadTarea> = {
      '1': 'Facil', '2': 'Medio', '3': 'Dificil',
    };

    try {
      const nueva = new Tarea({
        titulo,
        descripcion,
        dificultad: mapaDificultad[dif.trim()] ?? 'Facil',
        vencimiento: venc.trim() && !Number.isNaN(Date.parse(venc)) ? new Date(venc).toISOString() : null,
      });

      // Inmutabilidad en la actualización del estado de la lista
      this.tareas = [...this.tareas, nueva];
      this.repositorio.guardar(this.tareas);
      console.log(`✅ Tarea "${nueva.titulo}" creada con ID ${nueva.id}.`);
    } catch (error) {
      console.log(`⚠️ Error: ${(error as Error).message}`);
    }
  }

  private async menuEstadisticasYConsultas(): Promise<void> {
    const stats = calcularEstadisticas(this.tareas);
    console.log('\n📊 --- ESTADÍSTICAS GENERALES ---');
    console.log(`Total de tareas activas: ${stats.total}`);
    console.log('Por Estado:', stats.porEstado);
    console.log('Por Dificultad:', stats.porDificultad);

    const alta = inferirPrioridadAlta(this.tareas);
    const vencidas = inferirVencidas(new Date())(this.tareas);

    console.log(`\n🔥 Tareas de Prioridad Alta (${alta.length}):`);
    alta.forEach((t) => console.log(`  - [${t.id}] ${t.titulo}`));

    console.log(`\n⏰ Tareas Vencidas (${vencidas.length}):`);
    vencidas.forEach((t) => console.log(`  - [${t.id}] ${t.titulo} (Venció: ${t.vencimiento?.toLocaleDateString()})`));
  }
}
