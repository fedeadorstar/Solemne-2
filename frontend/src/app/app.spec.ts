import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { App } from './app';

describe('Proyectos', () => {
  function iniciar() {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const request = TestBed.inject(HttpTestingController).expectOne({
      method: 'GET',
      url: '/api/proyectos/',
    });
    return { fixture, request };
  }

  it('muestra la carga y luego la lista vacía', () => {
    const { fixture, request } = iniciar();
    expect(fixture.nativeElement.textContent).toContain('Cargando proyectos');
    request.flush([]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Aún no hay proyectos');
  });

  it('bloquea el envío sin nombre o sin fecha', () => {
    const { fixture, request } = iniciar();
    request.flush([]);
    const app = fixture.componentInstance;
    for (const [nombre, fecha_entrega] of [['', '2027-01-15'], ['   ', '2027-01-15'], ['Sitio', '']]) {
      app.formulario.patchValue({ nombre, fecha_entrega });
      app.guardar();
      TestBed.inject(HttpTestingController).expectNone('/api/proyectos/');
    }
  });

  it('conserva los datos tras un error y agrega el proyecto al reintentar', () => {
    const { fixture, request } = iniciar();
    request.flush([]);
    fixture.detectChanges();
    const app = fixture.componentInstance;
    const http = TestBed.inject(HttpTestingController);
    const datos = { nombre: 'Sitio', descripcion: '', prioridad: 'alta', fecha_entrega: '2027-01-15' } as const;
    app.formulario.setValue(datos);
    const boton = fixture.nativeElement.querySelector('button');
    boton.click();
    fixture.detectChanges();
    expect(boton.disabled).toBe(true);
    const post = { method: 'POST', url: '/api/proyectos/' };
    const intento = http.expectOne(post);
    expect(intento.request.body).toEqual(datos);
    intento.flush({ nombre: ['Nombre inválido'] }, { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Nombre inválido');
    expect(app.formulario.getRawValue()).toEqual(datos);
    app.campos.nombre.setValue('Sitio nuevo');
    boton.click();
    http.expectOne(post).flush({ ...datos, nombre: 'Sitio nuevo', id: 2, estado: 'pendiente' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('article').textContent).toContain('Sitio nuevo');
    expect(app.formulario.getRawValue()).toEqual({
      nombre: '', descripcion: '', prioridad: 'media', fecha_entrega: '',
    });
    http.verify();
  });

  const datosEdicion = {
    nombre: 'Web', descripcion: 'Inicio', prioridad: 'alta', fecha_entrega: '2027-01-15',
  } as const;
  const proyecto = { ...datosEdicion, id: 4, estado: 'en_progreso', avance_entregables: 0 };

  it('carga al desplegar y actualiza el avance solo con la respuesta del servidor', () => {
    const { fixture, request } = iniciar();
    const http = TestBed.inject(HttpTestingController);
    const url = '/api/proyectos/4/entregables/';
    request.flush([proyecto]);
    fixture.detectChanges();
    http.expectNone(url);
    const panel: HTMLDetailsElement = fixture.nativeElement.querySelector('details');
    panel.open = true;
    panel.dispatchEvent(new Event('toggle'));
    http.expectOne(url).flush([]);
    fixture.detectChanges();
    const item = { id: 8, nombre: 'Manual', completado: false };
    panel.querySelector('input')!.value = ' Manual ';
    panel.querySelector('button')!.click();
    const alta = http.expectOne({ method: 'POST', url });
    expect(alta.request.body).toEqual({ nombre: 'Manual' });
    alta.flush({ ...item, avance_entregables: 0 });
    fixture.detectChanges();
    const casilla = panel.querySelector<HTMLInputElement>('input[type=checkbox]')!;
    for (const completado of [true, false]) {
      casilla.click();
      fixture.detectChanges();
      expect(casilla.checked).toBe(!completado);
      const cambio = http.expectOne({ method: 'PATCH', url: url + '8/' });
      expect(cambio.request.body).toEqual({ completado });
      const avance = completado ? 100 : 0;
      cambio.flush({ ...item, completado, avance_entregables: avance });
      fixture.detectChanges();
      expect(casilla.checked).toBe(completado);
      expect(panel.querySelector('strong')!.textContent).toBe(avance + ' %');
      verificarResumen(fixture.nativeElement, [1, 0, 1, 0], 0);
    }
    http.verify();
  });

  function verificarResumen(pagina: HTMLElement, cifras: number[], avance: number) {
    const resumen = pagina.querySelector('app-resumen-proyectos')!;
    expect(resumen.textContent).toContain('Resumen general');
    expect(Array.from(resumen.querySelectorAll('dd'), el => Number(el.textContent))).toEqual(cifras);
    expect(resumen.querySelector('progress')?.value).toBe(avance);
    expect(resumen.textContent).toContain(avance + ' %');
  }

  it('oculta el resumen durante la carga y si falla la consulta', () => {
    const { fixture, request } = iniciar();
    expect(fixture.nativeElement.querySelector('app-resumen-proyectos')).toBeNull();
    request.flush({}, { status: 500, statusText: 'Error' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-resumen-proyectos')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('No se pudieron cargar');
  });

  it('muestra ceros hasta que se confirma la creación', () => {
    const { fixture, request } = iniciar();
    request.flush([]);
    fixture.detectChanges();
    verificarResumen(fixture.nativeElement, [0, 0, 0, 0], 0);
    fixture.componentInstance.formulario.setValue(datosEdicion);
    fixture.componentInstance.guardar();
    fixture.detectChanges();
    verificarResumen(fixture.nativeElement, [0, 0, 0, 0], 0);
    TestBed.inject(HttpTestingController).expectOne('/api/proyectos/')
      .flush({ ...proyecto, estado: 'pendiente' });
    fixture.detectChanges();
    verificarResumen(fixture.nativeElement, [1, 1, 0, 0], 0);
  });

  it('mantiene el resumen general al filtrar y recalcula al confirmar cada cambio', () => {
    const { fixture, request } = iniciar();
    const pagina = fixture.nativeElement;
    const app = fixture.componentInstance;
    const http = TestBed.inject(HttpTestingController);
    request.flush([proyecto, { ...proyecto, id: 5, estado: 'pendiente' },
      { ...proyecto, id: 6, nombre: 'Otro', estado: 'completado' }]);
    fixture.detectChanges();
    verificarResumen(pagina, [3, 1, 1, 1], 33);
    app.actualizarFiltro('busqueda', 'web');
    app.actualizarFiltro('estado', 'en_progreso');
    fixture.detectChanges();
    expect(pagina.querySelectorAll('article')).toHaveLength(1);
    verificarResumen(pagina, [3, 1, 1, 1], 33);
    app.cambiarEstado(app.proyectos()![0]);
    fixture.detectChanges();
    verificarResumen(pagina, [3, 1, 1, 1], 33);
    const url = '/api/proyectos/4/estado/';
    http.expectOne(url).flush({ ...proyecto, estado: 'completado' });
    fixture.detectChanges();
    verificarResumen(pagina, [3, 1, 0, 2], 67);
    app.cambiarEstado(app.proyectos()![0]);
    fixture.detectChanges();
    verificarResumen(pagina, [3, 1, 0, 2], 67);
    http.expectOne(url).flush(proyecto);
    fixture.detectChanges();
    verificarResumen(pagina, [3, 1, 1, 1], 33);
    http.verify();
  });

  it('precarga y permite cancelar sin modificar el proyecto', () => {
    const { fixture, request } = iniciar();
    request.flush([proyecto]);
    fixture.detectChanges();
    const app = fixture.componentInstance;
    const pagina = fixture.nativeElement;
    pagina.querySelector('article button').click();
    fixture.detectChanges();
    expect(app.formulario.getRawValue()).toEqual(datosEdicion);
    expect(pagina.textContent).toContain('Editar proyecto');
    app.campos.nombre.setValue('Borrador');
    pagina.querySelector('form button[type="button"]').click();
    fixture.detectChanges();
    expect(pagina.textContent).toContain('Nuevo proyecto');
    expect(app.campos.nombre.value).toBe('');
    expect(app.proyectos()?.[0].nombre).toBe('Web');
    TestBed.inject(HttpTestingController).verify();
  });

  it('reintenta la edición, reemplaza solo el seleccionado y permite crear', () => {
    const { fixture, request } = iniciar();
    const otro = { ...proyecto, id: 5, nombre: 'Otro' };
    request.flush([proyecto, otro]);
    fixture.detectChanges();
    const app = fixture.componentInstance;
    const http = TestBed.inject(HttpTestingController);
    fixture.nativeElement.querySelector('article button').click();
    fixture.detectChanges();
    const guardar = fixture.nativeElement.querySelector('button[type="submit"]');
    expect(guardar.textContent).toContain('Guardar cambios');
    app.campos.nombre.setValue('Portal');
    guardar.click();
    app.guardar();
    const patch = { method: 'PATCH', url: '/api/proyectos/4/' };
    const intento = http.expectOne(patch);
    const cambios = { ...datosEdicion, nombre: 'Portal' };
    expect(intento.request.body).toEqual(cambios);
    intento.flush(null, { status: 503, statusText: 'Unavailable' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No se pudo guardar');
    expect(app.formulario.getRawValue()).toEqual(cambios);
    guardar.click();
    const actualizado = { ...proyecto, ...cambios };
    http.expectOne(patch).flush(actualizado);
    expect(app.proyectos()).toEqual([actualizado, otro]);
    expect(app.campos.nombre.value).toBe('');
    app.formulario.setValue(datosEdicion);
    app.guardar();
    const nuevo = { ...datosEdicion, id: 6, estado: 'pendiente' };
    http.expectOne({ method: 'POST', url: '/api/proyectos/' }).flush(nuevo);
    expect(app.proyectos()).toEqual([actualizado, otro, nuevo]);
    http.verify();
  });

  it('informa si falla la consulta', () => {
    const { fixture, request } = iniciar();
    request.flush(null, { status: 503, statusText: 'Unavailable' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No se pudieron cargar');
  });

  it('muestra los campos de cada proyecto', () => {
    const { fixture, request } = iniciar();
    request.flush([{
      id: 1, nombre: 'Sitio web', descripcion: 'Portafolio', estado: 'en_progreso',
      prioridad: 'alta', fecha_entrega: '2027-01-15',
    }]);
    fixture.detectChanges();
    const texto = fixture.nativeElement.querySelector('article').textContent;
    for (const valor of ['Sitio web', 'Portafolio', 'En progreso', 'alta', '15/01/2027']) {
      expect(texto).toContain(valor);
    }
  });

  it('permite iniciar, completar y reabrir un proyecto desde el listado', () => {
    const { fixture, request } = iniciar();
    request.flush([{ ...proyecto, estado: 'pendiente' }]);
    const http = TestBed.inject(HttpTestingController);
    const patch = { method: 'PATCH', url: '/api/proyectos/4/estado/' };
    for (const [etiqueta, estado] of [
      ['Iniciar', 'en_progreso'], ['Completar', 'completado'], ['Reabrir', 'en_progreso'],
    ]) {
      fixture.detectChanges();
      const boton: HTMLButtonElement = fixture.nativeElement.querySelector('article .acciones-proyecto button:last-of-type');
      expect(boton.textContent?.trim()).toBe(etiqueta);
      boton.click();
      fixture.detectChanges();
      expect(boton.disabled).toBe(true);
      const cambio = http.expectOne(patch);
      expect(cambio.request.body).toEqual({ estado });
      cambio.flush({ ...proyecto, estado });
      expect(fixture.componentInstance.proyectos()).toEqual([{ ...proyecto, estado }]);
    }
    http.verify();
  });

  it('conserva el estado y muestra el error junto al proyecto', () => {
    const { fixture, request } = iniciar();
    request.flush([proyecto]);
    fixture.detectChanges();
    const tarjeta: HTMLElement = fixture.nativeElement.querySelector('article');
    const boton = tarjeta.querySelector<HTMLButtonElement>('.acciones-proyecto button:last-of-type')!;
    boton.click();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne({ method: 'PATCH', url: '/api/proyectos/4/estado/' }).flush(
      { estado: ['Esta transición de estado no está permitida.'] },
      { status: 400, statusText: 'Bad Request' },
    );
    fixture.detectChanges();
    expect(tarjeta.querySelector('[role="alert"]')?.textContent).toContain('no está permitida');
    expect(tarjeta.textContent).toContain('En progreso');
    expect(boton.disabled).toBe(false);
    http.verify();
  });

  const proyectosParaFiltrar = [
    { ...proyecto, id: 1, nombre: 'Portal Norte', descripcion: 'Primera fase', estado: 'pendiente', fecha_entrega: '2027-01-10' },
    { ...proyecto, id: 2, nombre: 'Catálogo', descripcion: 'Portal de ventas', estado: 'en_progreso', fecha_entrega: '2027-01-20' },
    { ...proyecto, id: 3, nombre: 'Inventario', descripcion: 'Interno', estado: 'pendiente', prioridad: 'baja', fecha_entrega: '2027-02-01' },
  ];

  function iniciarFiltros() {
    const { fixture, request } = iniciar();
    request.flush(proyectosParaFiltrar);
    fixture.detectChanges();
    const pagina: HTMLElement = fixture.nativeElement;
    const controles = pagina.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
      '.filtros-proyectos input, .filtros-proyectos select',
    );
    const cambiar = (indice: number, valor: string) => {
      const control = controles[indice];
      control.value = valor;
      control.dispatchEvent(new Event(control.tagName === 'SELECT' ? 'change' : 'input'));
      fixture.detectChanges();
    };
    const nombres = () => Array.from(pagina.querySelectorAll('article h2'), (el) => el.textContent);
    return { fixture, pagina, cambiar, nombres };
  }

  it('busca en nombre o descripción y combina estado y prioridad', () => {
    const { cambiar, nombres, pagina } = iniciarFiltros();
    cambiar(0, '  pOrTaL  ');
    expect(nombres()).toEqual(['Portal Norte', 'Catálogo']);
    cambiar(1, 'pendiente');
    cambiar(2, 'alta');
    expect(nombres()).toEqual(['Portal Norte']);
    cambiar(2, 'baja');
    expect(pagina.textContent).toContain('No hay proyectos que coincidan con los filtros');
  });

  it('incluye los límites de fecha, informa un rango invertido y limpia los filtros', () => {
    const { cambiar, nombres, pagina, fixture } = iniciarFiltros();
    cambiar(3, '2027-01-20');
    expect(nombres()).toEqual(['Catálogo', 'Inventario']);
    cambiar(3, '');
    cambiar(4, '2027-01-20');
    expect(nombres()).toEqual(['Portal Norte', 'Catálogo']);
    cambiar(3, '2027-01-20');
    expect(nombres()).toEqual(['Catálogo']);
    cambiar(3, '2027-01-21');
    expect(pagina.querySelector('#error-fechas')?.textContent).toContain('Desde debe ser anterior o igual a Hasta');
    pagina.querySelector<HTMLButtonElement>('.filtros-proyectos button')!.click();
    fixture.detectChanges();
    expect(pagina.querySelector('#error-fechas')).toBeNull();
    expect(nombres()).toEqual(['Portal Norte', 'Catálogo', 'Inventario']);
  });

  it('actualiza el listado sin quitar el filtro al cambiar un estado', () => {
    const { cambiar, nombres, pagina, fixture } = iniciarFiltros();
    cambiar(1, 'pendiente');
    expect(nombres()).toEqual(['Portal Norte', 'Inventario']);
    pagina.querySelector<HTMLButtonElement>('article .acciones-proyecto button:last-of-type')!.click();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne({ method: 'PATCH', url: '/api/proyectos/1/estado/' })
      .flush({ ...proyectosParaFiltrar[0], estado: 'en_progreso' });
    fixture.detectChanges();
    expect(nombres()).toEqual(['Inventario']);
    expect(pagina.querySelector<HTMLSelectElement>('.filtros-proyectos select')?.value).toBe('pendiente');
    http.verify();
  });

  it('avisa desde ayer hasta siete días y excluye completados', () => {
    vi.setSystemTime(new Date(2027, 0, 15, 23, 30));
    try {
      const { fixture, request } = iniciar();
      request.flush([
        ['2027-01-14', 'pendiente'],
        ['2027-01-15', 'en_progreso'],
        ['2027-01-16', 'pendiente'],
        ['2027-01-22', 'pendiente'],
        ['2027-01-23', 'pendiente'],
        ['2027-01-14', 'completado'],
      ].map(([fecha_entrega, estado], id) => ({ ...proyecto, id, fecha_entrega, estado })));
      fixture.detectChanges();
      const articulos = fixture.nativeElement.querySelectorAll('article');
      const avisos = Array.from(articulos as NodeListOf<HTMLElement>,
        (articulo) => articulo.querySelector('.aviso-entrega')?.textContent?.trim() ?? null);
      expect(avisos).toEqual(['Vencido', 'Vence hoy', 'Vence en 1 día', 'Vence en 7 días', null, null]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('actualiza el aviso al completar, reabrir y editar con una búsqueda activa', () => {
    vi.setSystemTime(new Date(2027, 0, 15, 23, 30));
    try {
      const { fixture, request } = iniciar();
      request.flush([proyecto]);
      const app = fixture.componentInstance;
      const http = TestBed.inject(HttpTestingController);
      app.actualizarFiltro('busqueda', 'web');
      const aviso = () => fixture.nativeElement.querySelector('.aviso-entrega')?.textContent?.trim();
      const url = '/api/proyectos/4/estado/';
      fixture.detectChanges();
      expect(aviso()).toBe('Vence hoy');
      for (const [estado, mensaje] of [['completado', undefined], ['en_progreso', 'Vence hoy']]) {
        fixture.nativeElement.querySelector('article .acciones-proyecto button:last-of-type').click();
        http.expectOne({ method: 'PATCH', url }).flush({ ...proyecto, estado });
        fixture.detectChanges();
        expect(aviso()).toBe(mensaje);
      }
      fixture.nativeElement.querySelector('article button').click();
      app.campos.fecha_entrega.setValue('2027-01-23');
      app.guardar();
      http.expectOne({ method: 'PATCH', url: '/api/proyectos/4/' })
        .flush({ ...proyecto, fecha_entrega: '2027-01-23' });
      fixture.detectChanges();
      expect(aviso()).toBeUndefined();
      expect(app.filtros().busqueda).toBe('web');
      http.verify();
    } finally {
      vi.useRealTimers();
    }
  });
});
