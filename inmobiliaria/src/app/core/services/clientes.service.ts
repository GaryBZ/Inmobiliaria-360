import { Injectable, inject, signal } from '@angular/core';
import { Cliente } from '../models';
import { StorageService } from './storage.service';

@Injectable({ providedIn: 'root' })
export class ClientesService {
  private readonly storageKey = 'inmogestion360.clientes';
  private readonly storage = inject(StorageService);
  private readonly items = signal<Cliente[]>(this.storage.read<Cliente>(this.storageKey));
  readonly clientes = this.items.asReadonly();
  crear(item: Cliente): Cliente { this.ensureUnique(item, item.id); this.items.update((items) => [...items, item]); this.persist(); return item; }
  obtenerPorId(id: string): Cliente | undefined { return this.items().find((item) => item.id === id); }
  actualizar(id: string, changes: Partial<Cliente>): Cliente {
    const current = this.obtenerPorId(id); if (!current) throw new Error(`No existe el cliente "${id}".`);
    const updated = { ...current, ...changes }; this.ensureUnique(updated, id);
    this.items.update((items) => items.map((item) => item.id === id ? updated : item)); this.persist(); return updated;
  }
  eliminar(id: string): void { if (!this.obtenerPorId(id)) throw new Error(`No existe el cliente "${id}".`); this.items.update((items) => items.filter((item) => item.id !== id)); this.persist(); }
  private ensureUnique(item: Cliente, id: string): void {
    if (this.items().some((current) => current.id !== id && current.identificacion === item.identificacion)) throw new Error('La identificación del cliente ya existe.');
  }
  private persist(): void { this.storage.write(this.storageKey, this.items()); }
}
