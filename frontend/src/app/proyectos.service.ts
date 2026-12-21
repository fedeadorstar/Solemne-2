import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

export interface Proyecto {
  id: number;
  nombre: string;
  descripcion: string;
  estado: 'pendiente' | 'en_progreso' | 'completado';
  prioridad: 'baja' | 'media' | 'alta';
  fecha_entrega: string;
}

type DatosProyecto = Omit<Proyecto, 'id' | 'estado'>;

@Injectable({ providedIn: 'root' })
export class ProyectosService {
  private readonly http = inject(HttpClient);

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
