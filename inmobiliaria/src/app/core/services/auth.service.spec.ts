import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthUser } from '../models';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.removeItem('inmogestion360.accessToken');
  });

  it('normalizes the backend agente role for staff access', () => {
    let user: AuthUser | undefined;

    service.login('agente1@inmo.test', 'password').subscribe((result) => {
      user = result;
    });

    const request = http.expectOne('http://localhost:3000/api/auth/login');
    request.flush({
      accessToken: 'test-token',
      user: {
        id: 'agent-id',
        email: 'agente1@inmo.test',
        nombres: 'Agente',
        apellidos: 'Uno',
        rol: 'agente'
      }
    });

    expect(user?.role).toBe('AGENT');
    expect(service.role()).toBe('AGENT');
  });
});
