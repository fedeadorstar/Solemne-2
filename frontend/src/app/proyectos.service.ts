import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

export interface Proyecto {
  avance_entregables: number;
  id: number;
  nombre: string;
  descripcion: string;
  estado: 'pendiente' | 'en_progreso' | 'completado';
  prioridad: 'baja' | 'media' | 'alta';
  fecha_entrega: string;
}

export interface Entregable {
  id: number;
  nombre: string;
  completado: boolean;
}

type DatosProyecto = Omit<Proyecto, 'id' | 'estado' | 'avance_entregables'>;
export type CambioEntregable = Entregable & Pick<Proyecto, 'avance_entregables'>;

@Injectable({ providedIn: 'root' })
export class ProyectosService {
  private readonly http = inject(HttpClient);

  entregables(id: number) {
    return this.http.get<Entregable[]>(`/api/proyectos/${id}/entregables/`, { timeout: 10000 });
  }

  agregarEntregable(id: number, nombre: string) {
    return this.http.post<CambioEntregable>(`/api/proyectos/${id}/entregables/`, { nombre }, { timeout: 10000 });
  }

  cambiarEntregable(id: number, item: Entregable) {
    const url = `/api/proyectos/${id}/entregables/${item.id}/`;
    return this.http.patch<CambioEntregable>(url, { completado: !item.completado }, { timeout: 10000 });
  }

  listar() {
    return this.http.get<Proyecto[]>('/api/proyectos/', { timeout: 10000 });
  }

  crear(datos: DatosProyecto) {
    return this.http.post<Proyecto>('/api/proyectos/', datos, { timeout: 10000 });
  }

  cambiarEstado(id: number, estado: Proyecto['estado']) {
    const url = '/api/proyectos/' + id + '/estado/';
    return this.http.patch<Proyecto>(url, { estado }, { timeout: 10000 });
  }

  editar(id: number, datos: DatosProyecto) {
    return this.http.patch<Proyecto>(`/api/proyectos/${id}/`, datos, { timeout: 10000 });
  }
}
