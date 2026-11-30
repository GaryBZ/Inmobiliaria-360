import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { TitleCasePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { switchMap, map } from 'rxjs';
import { Inmueble, InmuebleBase, Imagen, TipoInmueble } from '../../core/models';
import { ApiClientService } from '../../core/services/api-client.service';

interface ApiImage {
  url: string;
  principal?: boolean;
  alt?: string;
}

interface ApiCatalogProperty {
  id: string;
  referencia: string;
  tipo: TipoInmueble;
  modalidad: Inmueble['modalidad'];
  titulo: string;
  descripcion: string;
  direccion: string;
  ciudad: string;
  canton: string | null;
  zona: string | null;
  provincia: string;
  superficie: number | string;
  habitaciones: number;
  banos: number;
  precioVenta: number | string | null;
  precioAlquiler: number | string | null;
  estado: Inmueble['estado'];
  propietarioId: string;
  oficinaId: string;
  caracteristicas: string[];
  imagenes: ApiImage[] | null;
  piscina?: boolean;
  jardin?: boolean;
  estacionamientos?: number;
  tieneBodega?: boolean;
  tieneAcondicionamiento?: boolean;
  alturaLocalMetros?: number | string | null;
  oficinaNombre?: string;
  oficinaCustodiaLlaves?: boolean;
}

type CatalogResult =
  | { kind: 'list'; items: ApiCatalogProperty[] }
  | { kind: 'detail'; item: ApiCatalogProperty };

@Component({
  standalone: true,
  imports: [RouterLink, TitleCasePipe],
  templateUrl: './catalogo.component.html',
  styleUrl: './catalogo.component.css',
})
export class CatalogoComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiClientService);
  private readonly destroyRef = inject(DestroyRef);
  readonly fallbackUrl =
    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80';
  readonly types: TipoInmueble[] = [
    'casa',
    'departamento',
    'villa',
    'terreno',
    'local-comercial',
    'oficina',
  ];
  readonly properties = signal<Inmueble[]>([]);
  readonly detail = signal<Inmueble | null>(null);
  readonly detailOffice = signal<{ nombre: string; custodiaLlaves: boolean } | null>(null);
  readonly requestedId = signal<string | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly search = signal('');
  readonly city = signal('');
  readonly canton = signal('');
  readonly zone = signal('');
  readonly type = signal('');
  readonly mode = signal('');
  readonly availability = signal('');
  readonly minPrice = signal<number | undefined>(undefined);
  readonly maxPrice = signal<number | undefined>(undefined);
  readonly minSurface = signal<number | undefined>(undefined);
  readonly sort = signal('');
  readonly view = signal<'cards' | 'table'>('cards');
  readonly page = signal(1);
  readonly pageSize = 6;
  readonly galleryIndex = signal(0);
  readonly cities = computed(() =>
    [...new Set(this.properties().map((item) => item.ciudad))].sort(),
  );
  readonly filtered = computed(() => {
    const text = this.search().trim().toLowerCase();
    const result = this.properties()
      .filter(
        (item) =>
          (!text ||
            `${item.referencia} ${item.tipo} ${item.ciudad} ${item.direccion}`
              .toLowerCase()
              .includes(text)) &&
          (!this.city() || item.ciudad === this.city()) &&
          (!this.canton() || item.canton?.toLowerCase().includes(this.canton().toLowerCase())) &&
          (!this.zone() || item.zona?.toLowerCase().includes(this.zone().toLowerCase())) &&
          (!this.type() || item.tipo === this.type()) &&
          (!this.mode() || item.modalidad === this.mode() || item.modalidad === 'venta-alquiler') &&
          (!this.availability() || item.estado === this.availability()) &&
          (this.minPrice() === undefined || this.valuePrice(item) >= this.minPrice()!) &&
          (this.maxPrice() === undefined || this.valuePrice(item) <= this.maxPrice()!) &&
          (this.minSurface() === undefined || item.superficie >= this.minSurface()!),
      );
    return [...result].sort((a, b) =>
      this.sort() === 'price-asc'
        ? this.valuePrice(a) - this.valuePrice(b)
        : this.sort() === 'price-desc'
          ? this.valuePrice(b) - this.valuePrice(a)
          : this.sort() === 'surface-asc'
            ? a.superficie - b.superficie
            : this.sort() === 'surface-desc'
              ? b.superficie - a.superficie
              : 0,
    );
  });
  readonly pages = computed(() => Math.max(1, Math.ceil(this.filtered().length / this.pageSize)));
  readonly paged = computed(() =>
    this.filtered().slice((this.page() - 1) * this.pageSize, this.page() * this.pageSize),
  );

  ngOnInit(): void {
    this.route.paramMap.pipe(
      switchMap((params) => {
        const id = params.get('id');
        this.requestedId.set(id);
        this.detail.set(null);
        this.detailOffice.set(null);
        this.error.set('');
        this.loading.set(true);
        return id
          ? this.api.get<ApiCatalogProperty>(`catalogo/inmuebles/${encodeURIComponent(id)}`).pipe(
              map((item): CatalogResult => ({ kind: 'detail', item })),
            )
          : this.api.list<ApiCatalogProperty>('catalogo/inmuebles', { page: 1, limit: 100 }).pipe(
              map((items): CatalogResult => ({ kind: 'list', items })),
            );
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (result) => {
        if (result.kind === 'list') {
          this.properties.set(result.items.map((item) => this.toProperty(item)));
        } else {
          this.detail.set(this.toProperty(result.item));
          this.detailOffice.set({
            nombre: result.item.oficinaNombre ?? '',
            custodiaLlaves: Boolean(result.item.oficinaCustodiaLlaves),
          });
        }
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(
          error instanceof HttpErrorResponse && error.status === 404
            ? 'El inmueble solicitado no existe.'
            : 'No se pudo cargar el catálogo. Comprueba que el backend esté disponible.',
        );
      },
    });
  }

  value(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  number(event: Event): number | undefined {
    const raw = this.value(event);
    const value = Number(raw);
    return Number.isFinite(value) && raw !== '' ? value : undefined;
  }

  valuePrice(item: Inmueble): number {
    return item.modalidad === 'alquiler'
      ? (item.precioAlquiler ?? 0)
      : (item.precioVenta ?? item.precioAlquiler ?? 0);
  }

  price(item: Inmueble): string {
    const value = item.modalidad === 'alquiler' ? item.precioAlquiler : item.precioVenta;
    return value === undefined ? 'Consultar precio' : `$${value.toLocaleString('es-EC')}${item.modalidad === 'alquiler' ? ' / mes' : ''}`;
  }

  mainImage(item: Inmueble): string {
    return item.imagenes.find((image) => image.esPrincipal)?.url ?? item.imagenes[0]?.url ?? this.fallbackUrl;
  }

  fallback(event: Event): void {
    const image = event.target as HTMLImageElement;
    if (image.src !== this.fallbackUrl) image.src = this.fallbackUrl;
    else image.onerror = null;
  }

  clear(): void {
    this.search.set('');
    this.city.set('');
    this.canton.set('');
    this.zone.set('');
    this.type.set('');
    this.mode.set('');
    this.availability.set('');
    this.minPrice.set(undefined);
    this.maxPrice.set(undefined);
    this.minSurface.set(undefined);
    this.sort.set('');
    this.page.set(1);
  }

  private toProperty(item: ApiCatalogProperty): Inmueble {
    const images: Imagen[] = (item.imagenes ?? []).map((image, index) => ({
      id: `${item.id}-${index}`,
      url: this.imageUrl(image.url),
      alt: image.alt || item.titulo || item.referencia,
      esPrincipal: Boolean(image.principal),
    }));
    const common: InmuebleBase = {
      id: item.id,
      referencia: item.referencia,
      tipo: item.tipo,
      modalidad: item.modalidad,
      direccion: item.direccion,
      ciudad: item.ciudad,
      canton: item.canton ?? undefined,
      zona: item.zona ?? undefined,
      provincia: item.provincia,
      superficie: Number(item.superficie),
      habitaciones: Number(item.habitaciones),
      banos: Number(item.banos),
      estado: item.estado,
      propietarioId: item.propietarioId,
      oficinaId: item.oficinaId,
      caracteristicas: item.caracteristicas ?? [],
      imagenes: images,
      precioVenta: item.precioVenta === null ? undefined : Number(item.precioVenta),
      precioAlquiler: item.precioAlquiler === null ? undefined : Number(item.precioAlquiler),
    };
    if (item.tipo === 'villa') {
      return {
        ...common,
        tipo: 'villa',
        piscina: Boolean(item.piscina),
        jardin: Boolean(item.jardin),
        estacionamientos: Number(item.estacionamientos ?? 0),
      };
    }
    if (item.tipo === 'local-comercial') {
      return {
        ...common,
        tipo: 'local-comercial',
        tieneBodega: Boolean(item.tieneBodega),
        tieneAcondicionamiento: Boolean(item.tieneAcondicionamiento),
        alturaLocalMetros: Number(item.alturaLocalMetros ?? 0),
      };
    }
    return { ...common, tipo: item.tipo as Exclude<TipoInmueble, 'villa' | 'local-comercial'> };
  }

  private imageUrl(url: string): string {
    return url.startsWith('/uploads/') ? `${this.api.baseUrl.replace(/\/api$/, '')}${url}` : url;
  }
}
