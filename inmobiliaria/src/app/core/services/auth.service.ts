import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { AuthUser } from '../models';
import { environment } from '../../../environments/environment';

const API_URL = environment.apiBaseUrl.replace(/\/+$/, '');
const TOKEN_KEY = 'inmogestion360.accessToken';

interface LoginResponse {
  accessToken: string;
  user: ApiAuthUser;
}

interface ApiAuthUser {
  id: string;
  email: string;
  nombres: string;
  apellidos: string;
  role?: string;
  rol?: string;
  arrendatarioId?: string | null;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly currentUser = signal<AuthUser | null>(null);
  readonly user = this.currentUser.asReadonly();
  readonly isAuthenticated = computed(() => this.currentUser() !== null);
  readonly role = computed(() => this.currentUser()?.role ?? null);

  login(email: string, password: string): Observable<AuthUser> {
    return this.http.post<LoginResponse>(`${API_URL}/auth/login`, { email, password }).pipe(
      tap((response) => {
        localStorage.setItem(TOKEN_KEY, response.accessToken);
        this.currentUser.set(this.normalizeUser(response.user));
      }),
      map((response) => this.normalizeUser(response.user))
    );
  }

  restoreSession(): Observable<AuthUser> {
    return this.http.get<ApiAuthUser>(`${API_URL}/auth/profile`).pipe(
      map((user) => this.normalizeUser(user)),
      tap((user) => this.currentUser.set(user))
    );
  }

  token(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    this.currentUser.set(null);
  }

  private normalizeUser(user: ApiAuthUser): AuthUser {
    const role = (user.role ?? user.rol ?? '').toUpperCase();
    const roles: Record<string, AuthUser['role']> = {
      ADMIN: 'ADMIN',
      AGENT: 'AGENT',
      AGENTE: 'AGENT',
      TENANT: 'TENANT',
      ARRENDATARIO: 'TENANT'
    };
    const normalizedRole = roles[role];
    if (!user.id || !user.email || !user.nombres || !user.apellidos ||
        !normalizedRole) {
      throw new Error('El servidor devolvió un perfil de usuario incompleto o con un rol desconocido.');
    }
    return {
      id: user.id,
      email: user.email,
      nombres: user.nombres,
      apellidos: user.apellidos,
      role: normalizedRole,
      arrendatarioId: user.arrendatarioId ?? undefined
    };
  }
}
