import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

@Injectable({ providedIn: 'root' })
export class StorageService {
  private readonly platformId = inject(PLATFORM_ID);

  read<T>(key: string): T[] {
    if (!isPlatformBrowser(this.platformId)) {
      return [];
    }

    const raw = localStorage.getItem(key);
    if (!raw) {
      return [];
    }

    try {
      const value: unknown = JSON.parse(raw);
      if (!Array.isArray(value)) {
        throw new Error(`El valor almacenado para "${key}" no es una lista.`);
      }
      return value as T[];
    } catch (error) {
      console.error(`No se pudo leer la colección "${key}" de localStorage.`, error);
      return [];
    }
  }

  write<T>(key: string, value: T[]): void {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem(key, JSON.stringify(value));
    }
  }

  writeCollection(key: string, value: readonly unknown[]): void {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem(key, JSON.stringify(value));
    }
  }

  isEmpty(key: string): boolean {
    return this.read(key).length === 0;
  }
}
