import { Injectable, inject, signal } from '@angular/core';
import { Propietario } from '../models';
import { StorageService } from './storage.service';
import { InmueblesService } from './inmuebles.service';

@Injectable({ providedIn: 'root' })
export class PropietariosService {
  private readonly storageKey = 'inmogestion360.propietarios';
  private readonly storage = inject(StorageService);
  private readonly items = signal<Propietario[]>(this.storage.read<Propietario>(this.storageKey));
  readonly propietarios = this.items.asReadonly();

  private readonly inmuebles = inject(InmueblesService);

  crear(item: Propietario): Propietario { this.ensureUnique(item, item.id); this.items.update((items) => [...items, item]); this.persist(); return item; }
  obtenerPorId(id: string): Propietario | undefined { return this.items().find((item) => item.id === id); }
  actualizar(id: string, changes: Partial<Propietario>): Propietario {
    const current = this.obtenerPorId(id);
    if (!current) throw new Error(`No existe el propietario "${id}".`);
    const updated = { ...current, ...changes };
    this.ensureUnique(updated, id);
    this.items.update((items) => items.map((item) => item.id === id ? updated : item)); this.persist(); return updated;
  }
  eliminar(id: string): void {
    if (!this.obtenerPorId(id)) throw new Error(`No existe el propietario "${id}".`);
    if (this.inmuebles.inmuebles().some((item) => item.propietarioId === id)) throw new Error('No se puede eliminar un propietario con inmuebles asociados.');
    this.items.update((items) => items.filter((item) => item.id !== id)); this.persist();
  }
  private ensureUnique(item: Propietario, id: string): void {
    if (this.items().some((current) => current.id !== id && current.identificacion === item.identificacion)) throw new Error('La identificación del propietario ya existe.');
  }
  private persist(): void { this.storage.write(this.storageKey, this.items()); }
}
