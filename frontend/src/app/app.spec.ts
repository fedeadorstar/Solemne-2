import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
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
});
