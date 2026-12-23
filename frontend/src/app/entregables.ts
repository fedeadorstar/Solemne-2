import { Component, input, signal } from '@angular/core';
import { finalize, Observable } from 'rxjs';
import { Entregable, ProyectosService } from './proyectos.service';

export class EntregablesProyecto {
  readonly lista = signal<Entregable[] | null>(null);
  readonly ocupado = signal(false);
  readonly error = signal(false);

  constructor(
    private id: number,
    private servicio: ProyectosService,
    private actualizar: (avance: number) => void,
  ) {}

  cargar() {
    if (this.lista() !== null) return;
    this.solicitar(this.servicio.entregables(this.id), datos => this.lista.set(datos));
  }

  agregar(campo: HTMLInputElement) {
    const nombre = campo.value.trim();
    if (!nombre) return;
    this.solicitar(this.servicio.agregarEntregable(this.id, nombre), item => {
      this.lista.update(lista => [...lista!, item]);
      this.actualizar(item.avance_entregables);
      campo.value = '';
    });
  }

  cambiar(item: Entregable) {
    this.solicitar(this.servicio.cambiarEntregable(this.id, item), cambio => {
      this.lista.update(lista => lista!.map(e => e.id === item.id ? cambio : e));
      this.actualizar(cambio.avance_entregables);
    });
  }

  private solicitar<T>(peticion: Observable<T>, next: (dato: T) => void) {
    if (this.ocupado()) return;
    this.ocupado.set(true);
    this.error.set(false);
    peticion.pipe(finalize(() => this.ocupado.set(false))).subscribe({
      next, error: () => this.error.set(true),
    });
  }
}

@Component({
  selector: 'app-entregables',
  templateUrl: './entregables.html',
  styleUrl: './entregables.css',
})
export class Entregables {
  readonly grupo = input.required<EntregablesProyecto>();
  readonly avance = input.required<number>();
}
