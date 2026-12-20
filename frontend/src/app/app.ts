import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Proyecto, ProyectosService } from './proyectos.service';

@Component({
  selector: 'app-root',
  imports: [DatePipe],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  readonly proyectos = signal<Proyecto[] | null>(null);
  readonly error = signal(false);
  readonly estados = {
    pendiente: 'Pendiente',
    en_progreso: 'En progreso',
    completado: 'Completado',
  };

  constructor() {
    inject(ProyectosService).listar().subscribe({
      next: (datos) => this.proyectos.set(datos),
      error: () => this.error.set(true),
    });
  }
}
