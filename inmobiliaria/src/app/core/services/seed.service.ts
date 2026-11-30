import { Injectable, inject } from '@angular/core';
import { seedClientes, seedInmuebles, seedOficinas, seedPropietarios, seedVisitas } from '../data/seed.data';
import { StorageService } from './storage.service';

@Injectable({ providedIn: 'root' })
export class SeedService {
  private readonly storage = inject(StorageService);

  cargar(): void {
    const collections = [
      ['inmogestion360.inmuebles', seedInmuebles],
      ['inmogestion360.propietarios', seedPropietarios],
      ['inmogestion360.oficinas', seedOficinas],
      ['inmogestion360.clientes', seedClientes],
      ['inmogestion360.visitas', seedVisitas]
    ] as const;
    for (const [key, value] of collections) {
      if (this.storage.isEmpty(key)) this.storage.writeCollection(key, value);
    }
  }
}
