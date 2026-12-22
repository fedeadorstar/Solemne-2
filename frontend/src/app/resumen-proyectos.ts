import { Component, computed, input } from '@angular/core';
import { Proyecto } from './proyectos.service';

@Component({
  selector: 'app-resumen-proyectos',
  templateUrl: './resumen-proyectos.html',
  styleUrl: './resumen-proyectos.css',
})
export class ResumenProyectos {
  readonly proyectos = input.required<readonly Proyecto[]>();
  readonly resumen = computed(() => {
    const lista = this.proyectos();
    const total = lista.length;
    const conteos = { pendiente: 0, en_progreso: 0, completado: 0 };
    for (const proyecto of lista) {
      conteos[proyecto.estado]++;
    }
    const avance = total ? Math.round(conteos.completado / total * 100) : 0;
    return { total, ...conteos, avance };
  });
}
