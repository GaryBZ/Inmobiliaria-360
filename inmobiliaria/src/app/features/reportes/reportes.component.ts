import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe, TitleCasePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Inmueble } from '../../core/models';
import { InmueblesService } from '../../core/services/inmuebles.service';
import { OficinasService } from '../../core/services/oficinas.service';
import { PropietariosService } from '../../core/services/propietarios.service';
import { VisitasService } from '../../core/services/visitas.service';
import { ClientesService } from '../../core/services/clientes.service';

@Component({
  standalone: true,
  imports: [RouterLink, DatePipe, TitleCasePipe],
  templateUrl: './reportes.component.html',
  styleUrl: './reportes.component.css',
})
export class ReportesComponent {
  private readonly route = inject(ActivatedRoute);
  readonly properties = inject(InmueblesService);
  readonly owners = inject(PropietariosService);
  readonly offices = inject(OficinasService);
  readonly visits = inject(VisitasService);
  readonly clients = inject(ClientesService);
  readonly fallbackUrl =
    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80';
  readonly types = ['casa', 'departamento', 'villa', 'terreno', 'local-comercial', 'oficina'];
  readonly requestedId = computed(() => this.route.snapshot.paramMap.get('id'));
  readonly property = computed(() => {
    const id = this.requestedId();
    return id ? this.properties.obtenerPorId(id) : undefined;
  });
  readonly propertyVisits = computed(() => {
    const id = this.requestedId();
    return id ? this.visits.visitas().filter((item) => item.inmuebleId === id) : [];
  });
  readonly search = signal('');
  readonly city = signal('');
  readonly type = signal('');
  readonly state = signal('');
  readonly cities = computed(() =>
    [...new Set(this.properties.inmuebles().map((item) => item.ciudad))].sort(),
  );
  readonly filtered = computed(() => {
    const text = this.search().toLowerCase();
    return this.properties
      .inmuebles()
      .filter(
        (item) =>
          (!text || `${item.referencia} ${item.ciudad}`.toLowerCase().includes(text)) &&
          (!this.city() || item.ciudad === this.city()) &&
          (!this.type() || item.tipo === this.type()) &&
          (!this.state() || item.estado === this.state()),
      );
  });
  owner(id: string) {
    return this.owners.obtenerPorId(id);
  }
  office(id: string) {
    return this.offices.obtenerPorId(id);
  }
  clientName(id: string): string {
    const client = this.clients.obtenerPorId(id);
    return client ? `${client.nombres} ${client.apellidos}` : id;
  }
  value(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }
  fallback(event: Event): void {
    const image = event.target as HTMLImageElement;
    image.onerror = null;
    image.src = this.fallbackUrl;
  }
  print(): void {
    window.print();
  }
  clear(): void {
    this.search.set('');
    this.city.set('');
    this.type.set('');
    this.state.set('');
  }
}
