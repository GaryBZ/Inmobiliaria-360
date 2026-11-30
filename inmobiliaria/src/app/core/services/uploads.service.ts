import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface UploadedImage {
  filename: string;
  url: string;
  mimeType: string;
  size: number;
}

@Injectable({ providedIn: 'root' })
export class UploadsService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiBaseUrl.replace(/\/+$/, '');
  private readonly serverUrl = this.apiUrl.replace(/\/api$/, '');

  upload(file: File): Observable<UploadedImage> {
    const body = new FormData();
    body.append('file', file);
    return this.http.post<UploadedImage>(`${this.apiUrl}/uploads/images`, body);
  }

  imageUrl(path: string): string {
    if (/^https?:\/\//i.test(path)) return path;
    return `${this.serverUrl}/${path.replace(/^\/+/, '')}`;
  }
}
