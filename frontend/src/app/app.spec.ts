import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('Conexión con Django', () => {
  for (const conectado of [true, false]) {
    it(conectado ? 'confirma la conexión' : 'informa del error', () => {
      TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
      const fixture = TestBed.createComponent(App);
      const request = TestBed.inject(HttpTestingController).expectOne({ method: 'GET', url: '/api/health/' });
      if (conectado) {
        request.flush({ status: 'ok' });
      } else {
        request.flush(null, { status: 503, statusText: 'Unavailable' });
      }
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain(
        conectado ? 'Servidor conectado' : 'No se pudo conectar',
      );
    });
  }
});
