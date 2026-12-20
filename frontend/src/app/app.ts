import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  readonly estado = signal('Comprobando conexión…');

  constructor() {
    inject(HttpClient).get<{ status: string }>('/api/health/', { timeout: 5000 }).subscribe({
      next: ({ status }) => this.estado.set(status === 'ok' ? 'Servidor conectado' : 'Respuesta inesperada del servidor'),
      error: () => this.estado.set('No se pudo conectar al servidor. Recarga la página para reintentar.'),
    });
  }
}
