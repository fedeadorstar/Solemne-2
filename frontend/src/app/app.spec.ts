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
