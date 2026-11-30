import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../../environments/environment';

const TOKEN_KEY = 'inmogestion360.accessToken';
const API_BASE_URL = environment.apiBaseUrl.replace(/\/+$/, '');

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token || !request.url.startsWith(`${API_BASE_URL}/`) || request.url.endsWith('/auth/login')) {
    return next(request);
  }
  return next(request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
