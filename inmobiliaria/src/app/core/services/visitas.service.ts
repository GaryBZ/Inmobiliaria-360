import { Injectable, inject, signal } from '@angular/core';
import { Visita } from '../models';
import { StorageService } from './storage.service';

@Injectable({ providedIn: 'root' })
export class VisitasService {
  private readonly storageKey = 'inmogestion360.visitas';
  private readonly storage = inject(StorageService);
  private readonly items = signal<Visita[]>(this.storage.read<Visita>(this.storageKey));
  readonly visitas = this.items.asReadonly();
  crear(item: Visita): Visita { this.ensureAvailable(item, item.id); this.items.update((items) => [...items, item]); this.persist(); return item; }
  obtenerPorId(id: string): Visita | undefined { return this.items().find((item) => item.id === id); }
  actualizar(id: string, changes: Partial<Visita>): Visita {
    const current = this.obtenerPorId(id); if (!current) throw new Error(`No existe la visita "${id}".`);
    const updated = { ...current, ...changes }; this.ensureAvailable(updated, id);
    this.items.update((items) => items.map((item) => item.id === id ? updated : item)); this.persist(); return updated;
  }
  eliminar(id: string): void { if (!this.obtenerPorId(id)) throw new Error(`No existe la visita "${id}".`); this.items.update((items) => items.filter((item) => item.id !== id)); this.persist(); }
  private ensureAvailable(item: Visita, id: string): void {
    if (this.items().some((current) => current.id !== id && current.inmuebleId === item.inmuebleId && current.fechaHora === item.fechaHora && current.estado !== 'cancelada')) {
      throw new Error('No puede haber dos visitas para el mismo inmueble en la misma fecha y hora.');
    }
  }
  private persist(): void { this.storage.write(this.storageKey, this.items()); }
}
