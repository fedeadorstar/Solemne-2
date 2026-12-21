import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { Proyecto, ProyectosService } from './proyectos.service';

@Component({
  selector: 'app-root',
  imports: [DatePipe, ReactiveFormsModule],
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
  readonly error = signal(false);
  readonly estados = {
    pendiente: 'Pendiente',
    en_progreso: 'En progreso',
    completado: 'Completado',
  };

  constructor() {
    this.servicio.listar().subscribe({
      next: (datos) => this.proyectos.set(datos),
      error: () => this.error.set(true),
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
        this.proyectos.update(lista => id === null
          ? [...(lista ?? []), proyecto]
          : lista!.map(actual => actual.id === id ? proyecto : actual));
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
