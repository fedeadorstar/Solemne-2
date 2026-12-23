import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { Proyecto, ProyectosService } from './proyectos.service';
import { ResumenProyectos } from './resumen-proyectos';
import { Entregables, EntregablesProyecto } from './entregables';

const filtrosIniciales = { busqueda: '', estado: '', prioridad: '', desde: '', hasta: '' };

function diaCalendario(anio: number, mes: number, dia: number) {
  // Se numeran fechas de calendario para que los cambios de hora local no alteren la diferencia.
  const fecha = new Date(0);
  fecha.setUTCFullYear(anio, mes - 1, dia);
  return fecha.getTime() / 86_400_000;
}

@Component({
  selector: 'app-root',
  imports: [DatePipe, ReactiveFormsModule, ResumenProyectos, Entregables],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly servicio = inject(ProyectosService);
  private readonly fb = inject(NonNullableFormBuilder);
  readonly formulario = this.fb.group({
    nombre: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(200)]],
    descripcion: '',
    prioridad: this.fb.control<Proyecto['prioridad']>('media'),
    fecha_entrega: ['', Validators.required],
  });
  readonly campos = this.formulario.controls;
  readonly idEdicion = signal<number | null>(null);
  readonly guardando = signal(false);
  readonly errorGuardar = signal(false);
  readonly proyectos = signal<Proyecto[] | null>(null);
  protected readonly listas = new Map<number, EntregablesProyecto>();
  readonly error = signal(false);
  readonly filtros = signal(filtrosIniciales);
  readonly rangoInvalido = computed(() => {
    const { desde, hasta } = this.filtros();
    return Boolean(desde && hasta && desde > hasta);
  });
  readonly proyectosFiltrados = computed(() => {
    const { busqueda, estado, prioridad, desde, hasta } = this.filtros();
    const consulta = busqueda.trim().toLowerCase();
    const aplicarFechas = !this.rangoInvalido();

    return (this.proyectos() ?? []).filter((proyecto) =>
      (!consulta || proyecto.nombre.toLowerCase().includes(consulta)
        || proyecto.descripcion.toLowerCase().includes(consulta))
      && (!estado || proyecto.estado === estado)
      && (!prioridad || proyecto.prioridad === prioridad)
      && (!aplicarFechas || ((!desde || proyecto.fecha_entrega >= desde)
        && (!hasta || proyecto.fecha_entrega <= hasta))),
    );
  });
  readonly estadosGuardando = signal<ReadonlySet<number>>(new Set());
  readonly erroresEstado = signal<Partial<Record<number, string>>>({});
  readonly accionesEstado = {
    pendiente: { etiqueta: 'Iniciar', siguiente: 'en_progreso' },
    en_progreso: { etiqueta: 'Completar', siguiente: 'completado' },
    completado: { etiqueta: 'Reabrir', siguiente: 'en_progreso' },
  } as const;
  readonly estados = {
    pendiente: 'Pendiente',
    en_progreso: 'En progreso',
    completado: 'Completado',
  };

  constructor() {
    this.servicio.listar().subscribe({
      next: (datos) => {
        datos.forEach(p => this.prepararEntregables(p.id));
        this.proyectos.set(datos);
      },
      error: () => this.error.set(true),
    });
  }

  private prepararEntregables(id: number) {
    this.listas.set(id, new EntregablesProyecto(id, this.servicio, avance_entregables => {
      this.proyectos.update(lista => lista?.map(p => p.id === id ? { ...p, avance_entregables } : p) ?? null);
    }));
  }

  actualizarFiltro(campo: keyof typeof filtrosIniciales, valor: string) {
    this.filtros.update((filtros) => ({ ...filtros, [campo]: valor }));
  }

  limpiarFiltros() {
    this.filtros.set(filtrosIniciales);
  }

  avisoEntrega(proyecto: Proyecto) {
    if (proyecto.estado === 'completado') return null;

    const hoy = new Date();
    const [anio, mes, dia] = proyecto.fecha_entrega.split('-').map(Number);
    const dias = diaCalendario(anio, mes, dia)
      - diaCalendario(hoy.getFullYear(), hoy.getMonth() + 1, hoy.getDate());

    if (dias < 0) return { texto: 'Vencido', vencido: true };
    if (dias === 0) return { texto: 'Vence hoy', vencido: false };
    if (dias <= 7) {
      return { texto: dias === 1 ? 'Vence en 1 día' : 'Vence en ' + dias + ' días', vencido: false };
    }
    return null;
  }

  cambiarEstado(proyecto: Proyecto) {
    const { id, estado } = proyecto;
    if (this.estadosGuardando().has(id)) return;
    this.erroresEstado.update((errores) => ({ ...errores, [id]: undefined }));
    this.estadosGuardando.update((ids) => new Set([...ids, id]));
    this.servicio.cambiarEstado(id, this.accionesEstado[estado].siguiente)
      .pipe(finalize(() => this.estadosGuardando.update((ids) => {
        const pendientes = new Set(ids);
        pendientes.delete(id);
        return pendientes;
      })))
      .subscribe({
        next: (actualizado) => this.proyectos.update((lista) => lista?.map((actual) =>
          actual.id === id ? { ...actual, estado: actualizado.estado } : actual) ?? null),
        error: ({ error }) => {
          const mensaje = error?.estado?.[0];
          this.erroresEstado.update((errores) => ({
            ...errores,
            [id]: typeof mensaje === 'string' ? mensaje : 'No se pudo cambiar el estado.',
          }));
        },
      });
  }

  editar(proyecto: Proyecto) {
    this.idEdicion.set(proyecto.id);
    this.errorGuardar.set(false);
    this.formulario.reset(proyecto);
  }

  nuevoProyecto() {
    this.idEdicion.set(null);
    this.errorGuardar.set(false);
    this.formulario.reset();
  }

  guardar() {
    if (this.guardando()) return;
    this.errorGuardar.set(false);
    this.formulario.markAllAsTouched();
    if (this.formulario.invalid) return;

    const datos = this.formulario.getRawValue();
    datos.nombre = datos.nombre.trim();
    this.guardando.set(true);
    const id = this.idEdicion();
    const solicitud = id === null ? this.servicio.crear(datos) : this.servicio.editar(id, datos);
    solicitud.pipe(
      finalize(() => this.guardando.set(false)),
    ).subscribe({
      next: (proyecto) => {
        if (id === null) this.prepararEntregables(proyecto.id);
        this.proyectos.update(lista => id === null
          ? [...(lista ?? []), proyecto]
          : lista!.map(actual => actual.id === id
            ? { ...actual, nombre: proyecto.nombre, descripcion: proyecto.descripcion,
                prioridad: proyecto.prioridad, fecha_entrega: proyecto.fecha_entrega }
            : actual));
        this.nuevoProyecto();
      },
      error: ({ error }) => {
        for (const [campo, control] of Object.entries(this.campos)) {
          const mensajes = error?.[campo];
          if (Array.isArray(mensajes) && mensajes.length) {
            control.setErrors({ servidor: mensajes.join(' ') });
          }
        }
        this.errorGuardar.set(this.formulario.valid);
      },
    });
  }
}
