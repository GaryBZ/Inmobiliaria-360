import { Injectable, inject, signal } from '@angular/core';
import { Inmueble } from '../models';
import { StorageService } from './storage.service';

@Injectable({ providedIn: 'root' })
export class InmueblesService {
  private readonly storageKey = 'inmogestion360.inmuebles';
  private readonly storage = inject(StorageService);
  private readonly items = signal<Inmueble[]>(this.storage.read<Inmueble>(this.storageKey));
  readonly inmuebles = this.items.asReadonly();

  crear(inmueble: Inmueble): Inmueble {
    this.validate(inmueble);
    if (this.items().some((item) => item.referencia.toLowerCase() === inmueble.referencia.toLowerCase())) {
      throw new Error(`La referencia "${inmueble.referencia}" ya existe.`);
    }
    this.items.update((items) => [...items, inmueble]);
    this.persist();
    return inmueble;
  }

  obtenerPorId(id: string): Inmueble | undefined {
    return this.items().find((item) => item.id === id);
  }

  actualizar(id: string, changes: Partial<Inmueble>): Inmueble {
    const current = this.obtenerPorId(id);
    if (!current) throw new Error(`No existe el inmueble "${id}".`);
    const updated = { ...current, ...changes } as Inmueble;
    this.validate(updated);
    if (this.items().some((item) => item.id !== id && item.referencia.toLowerCase() === updated.referencia.toLowerCase())) {
      throw new Error(`La referencia "${updated.referencia}" ya existe.`);
    }
    this.items.update((items) => items.map((item) => item.id === id ? updated : item));
    this.persist();
    return updated;
  }

  eliminar(id: string): void {
    if (!this.obtenerPorId(id)) throw new Error(`No existe el inmueble "${id}".`);
    this.items.update((items) => items.filter((item) => item.id !== id));
    this.persist();
  }

  private validate(inmueble: Inmueble): void {
    if (inmueble.superficie < 0) throw new Error('La superficie no puede ser negativa.');
    if (inmueble.precioVenta !== undefined && inmueble.precioVenta < 0) throw new Error('El precio de venta no puede ser negativo.');
    if (inmueble.precioAlquiler !== undefined && inmueble.precioAlquiler < 0) throw new Error('El precio de alquiler no puede ser negativo.');
    if ((inmueble.modalidad === 'venta' || inmueble.modalidad === 'venta-alquiler') && inmueble.precioVenta === undefined) {
      throw new Error('La modalidad requiere un precio de venta.');
    }
    if ((inmueble.modalidad === 'alquiler' || inmueble.modalidad === 'venta-alquiler') && inmueble.precioAlquiler === undefined) {
      throw new Error('La modalidad requiere un precio de alquiler.');
    }
  }

  private persist(): void {
    this.storage.write(this.storageKey, this.items());
  }
}
