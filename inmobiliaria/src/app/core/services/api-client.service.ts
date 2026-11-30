import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiPage } from '../models';
import { environment } from '../../../environments/environment';

const API_URL = environment.apiBaseUrl.replace(/\/+$/, '');

@Injectable({ providedIn: 'root' })
export class ApiClientService {
  private readonly http = inject(HttpClient);
  readonly baseUrl = API_URL;

  get<T>(path: string, query?: Record<string, string | number | boolean | undefined>): Observable<T> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query ?? {})) {
      if (value !== undefined && value !== '') params = params.set(key, String(value));
    }
    return this.http.get<T>(`${API_URL}/${path}`, { params });
  }

  list<T>(path: string, query?: Record<string, string | number | boolean | undefined>): Observable<T[]> {
    return this.get<T[] | ApiPage<T>>(path, query).pipe(
      map((response) => Array.isArray(response) ? response : response.items)
    );
  }

  create<T>(path: string, payload: unknown): Observable<T> {
    return this.http.post<T>(`${API_URL}/${path}`, payload);
  }

  update<T>(path: string, id: string, payload: unknown): Observable<T> {
    return this.http.patch<T>(`${API_URL}/${path}/${encodeURIComponent(id)}`, payload);
  }

  delete(path: string, id: string): Observable<void> {
    return this.http.delete<void>(`${API_URL}/${path}/${encodeURIComponent(id)}`);
  }

  download(path: string, query?: Record<string, string | number | boolean | undefined>): Observable<Blob> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query ?? {})) {
      if (value !== undefined && value !== '') params = params.set(key, String(value));
    }
    return this.http.get(`${API_URL}/${path}`, { params, responseType: 'blob' });
  }
}
