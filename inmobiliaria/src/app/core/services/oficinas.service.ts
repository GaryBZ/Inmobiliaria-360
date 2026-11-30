import { Injectable, inject, signal } from '@angular/core';
import { Oficina } from '../models';
import { StorageService } from './storage.service';
import { InmueblesService } from './inmuebles.service';

@Injectable({ providedIn: 'root' })
export class OficinasService {
  private readonly storageKey = 'inmogestion360.oficinas';
  private readonly storage = inject(StorageService);
  private readonly items = signal<Oficina[]>(this.storage.read<Oficina>(this.storageKey));
  readonly oficinas = this.items.asReadonly();
  private readonly inmuebles = inject(InmueblesService);
  crear(item: Oficina): Oficina { this.ensureUnique(item, item.id); this.items.update((items) => [...items, item]); this.persist(); return item; }
  obtenerPorId(id: string): Oficina | undefined { return this.items().find((item) => item.id === id); }
  actualizar(id: string, changes: Partial<Oficina>): Oficina {
    const current = this.obtenerPorId(id); if (!current) throw new Error(`No existe la oficina "${id}".`);
    const updated = { ...current, ...changes }; this.ensureUnique(updated, id);
    this.items.update((items) => items.map((item) => item.id === id ? updated : item)); this.persist(); return updated;
  }
  eliminar(id: string): void {
    if (!this.obtenerPorId(id)) throw new Error(`No existe la oficina "${id}".`);
    if (this.inmuebles.inmuebles().some((item) => item.oficinaId === id)) throw new Error('No se puede eliminar una oficina con inmuebles asociados.');
    this.items.update((items) => items.filter((item) => item.id !== id)); this.persist();
  }
  private ensureUnique(item: Oficina, id: string): void {
    if (this.items().some((current) => current.id !== id && current.nombre.toLowerCase() === item.nombre.toLowerCase())) throw new Error('El nombre de la oficina ya existe.');
  }
  private persist(): void { this.storage.write(this.storageKey, this.items()); }
}
