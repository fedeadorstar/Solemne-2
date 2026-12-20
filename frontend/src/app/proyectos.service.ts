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

@Injectable({ providedIn: 'root' })
export class ProyectosService {
  private readonly http = inject(HttpClient);

  listar() {
    return this.http.get<Proyecto[]>('/api/proyectos/', { timeout: 10000 });
  }

  crear(datos: Omit<Proyecto, 'id' | 'estado'>) {
    return this.http.post<Proyecto>('/api/proyectos/', datos, { timeout: 10000 });
  }
}
